import { createMiddleware } from "hono/factory";
import { getCookie } from "hono/cookie";
import { HTTPException } from "hono/http-exception";
import { sql, query } from "../db.js";

export const requireAuth = createMiddleware<{
  Variables: {
    userId: number;
  };
}>(async (c, next) => {
  const sessionId = getCookie(c, "__Host-session");
  if (!sessionId) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }
  const result = query(
    sql` SELECT user_id 
    FROM sessions 
    WHERE id = ${sessionId}
    AND expires_at > ${new Date().toISOString()}`,
  );
  if (result.length === 0) {
    throw new HTTPException(401, { message: "Unauthorized" });
  }
  const userId = result[0].user_id;

  if (typeof userId !== "number") {
    throw new Error("Invalid user ID");
  }

  c.set("userId", userId);
  await next();
});
