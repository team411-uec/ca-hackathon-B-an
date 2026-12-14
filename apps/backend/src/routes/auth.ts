import * as argon2 from "argon2";
import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { notImplemented } from "../error.js";
import { sql, query } from "../db.js";
import { HTTPException } from "hono/http-exception";
import { randomBytes } from "node:crypto";
import { setCookie } from "hono/cookie";

const credentialsBodyValidator = zValidator(
  "json",
  z.object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(8).max(256),
  }),
);

export const authRoute = new Hono()
  .post("/signup", credentialsBodyValidator, async (c) => {
    const { username, password } = c.req.valid("json");
    const passwordHash = await argon2.hash(password);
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
    const sessionId = randomBytes(32).toString("base64");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    query(sql`
      INSERT INTO sessions(id, user_id, expires_at)
      VALUES (${sessionId}, ${userId}, ${expiresAt.toISOString()})
      `);
    // cookie設定
    setCookie(c, "__Host-session", sessionId, {
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      expires: expiresAt,
    });
    return c.json({}, 201);
  })

  .post("/signin", credentialsBodyValidator, async (c) => {
    return notImplemented(c.json({}, 200));
  });
