import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { notImplemented } from "../error.js";

const credentialsBodyValidator = zValidator(
  "json",
  z.object({
    username: z.string().trim().min(1).max(100),
    password: z.string().min(8).max(256),
  }),
);

export const authRoute = new Hono()
  .post("/signup", credentialsBodyValidator, async (c) => {
    return notImplemented(c.json({}, 201));
  })
  .post("/signin", credentialsBodyValidator, async (c) => {
    return notImplemented(c.json({}, 200));
  });
