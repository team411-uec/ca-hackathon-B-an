import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { notImplemented } from "../error.js";

const imageIdParamValidator = zValidator("param", z.object({ id: z.string().trim().min(1) }));

export const imagesRoute = new Hono()
  .post("/", async (c) => {
    return notImplemented(
      c.json({ id: "example_image_id", url: "/api/images/example_image_id" }, 201),
    );
  })
  .get("/:id", imageIdParamValidator, async (c) => {
    return notImplemented(c.body(new Uint8Array(), 200));
  });
