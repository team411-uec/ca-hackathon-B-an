import * as argon2 from "argon2";
import { Hono, type Context } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { sql, query } from "../db.js";
import { HTTPException } from "hono/http-exception";
import { randomBytes } from "node:crypto";
import { getCookie, setCookie } from "hono/cookie";
import { rateLimiter } from "hono-rate-limiter";
import { hashSessionId } from "../session.js";
import { logger } from "../logger.js";

const credentialsBodyValidator = zValidator(
  "json",
  z.object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(8).max(256),
  }),
);

const signinRateLimiter = rateLimiter({
  windowMs: 60 * 1000,
  limit: 5,
  keyGenerator: async (c) => {
    const { username } = await c.req.json<{ username: string }>();
    return username.trim();
  },
});

const createSession = (c: Context, userId: number) => {
  const sessionId = randomBytes(32).toString("base64");
  const sessionHash = hashSessionId(sessionId);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const oldSessionId = getCookie(c, "__Host-session");

  query(sql`
      INSERT INTO sessions(id, user_id, expires_at)
      VALUES (${sessionHash}, ${userId}, ${expiresAt.toISOString()})
      `);

  if (oldSessionId) {
    query(sql`DELETE FROM sessions WHERE id = ${hashSessionId(oldSessionId)}`);
  }

  return { sessionId, expiresAt };
};

const setSessionCookie = (c: Context, sessionId: string, expiresAt: Date) => {
  setCookie(c, "__Host-session", sessionId, {
    secure: true,
    httpOnly: true,
    sameSite: "Lax",
    path: "/",
    expires: expiresAt,
  });
};

export const deleteExpiredSessions = () => {
  try {
    query(
      sql` DELETE FROM sessions 
      WHERE expires_at <= ${new Date().toISOString()}`,
    );
  } catch (error) {
    logger.error(`Failed to delete expired sessions`, error);
  }
};

export const authRoute = new Hono()
  .post("/signup", credentialsBodyValidator, async (c) => {
    const { username, password } = c.req.valid("json");
    const passwordHash = await argon2.hash(password);

    let session: { sessionId: string; expiresAt: Date };

    query(sql`BEGIN`);

    try {
      const result = query(sql`
        INSERT INTO users (name, password_hash)
        VALUES (${username}, ${passwordHash})
        ON CONFLICT(name) DO NOTHING
        RETURNING id
      `);

      if (result.length === 0) {
        throw new HTTPException(409, {
          message: "Username already exists",
        });
      }

      const userId = result[0].id;

      if (typeof userId !== "number") {
        throw new Error("Invalid user ID");
      }

      session = createSession(c, userId);
      query(sql`COMMIT`);
    } catch (error) {
      query(sql`ROLLBACK`);
      throw error;
    }

    setSessionCookie(c, session.sessionId, session.expiresAt);
    return c.json({}, 201);
  })

  .post("/signin", credentialsBodyValidator, signinRateLimiter, async (c) => {
    const { username, password } = c.req.valid("json");
    const result = query(sql`
      SELECT id, password_hash FROM users WHERE name = ${username}
    `);
    const user = result[0];

    if (!user) {
      logger.event({
        id: "auth:failed",
        level: "warn",
        message: "Failed login attempt for username",
        object: { username },
      });
      throw new HTTPException(401, {
        message: "Invalid username or password",
      });
    }
    const verified = await argon2.verify(String(user.password_hash), password);

    if (!verified) {
      logger.event({
        id: "auth:failed",
        level: "warn",
        message: "Failed login attempt for username",
        object: { username },
      });
      throw new HTTPException(401, {
        message: "Invalid username or password",
      });
    }

    const userId = user.id;
    if (typeof userId === "number") {
      const session = createSession(c, userId);
      setSessionCookie(c, session.sessionId, session.expiresAt);
    } else {
      throw new Error("Invalid user ID");
    }
    return c.json({}, 200);
  });
