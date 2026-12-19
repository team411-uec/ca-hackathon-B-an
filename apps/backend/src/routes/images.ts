import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getImage, saveImage, UnsupportedImageTypeError } from "../images.js";
import { HTTPException } from "hono/http-exception";
import type { HonoEnv } from "../types.js";
import { bodyLimit } from "hono/body-limit";

const imageIdParamValidator = zValidator(
  "param",
  z.object({ id: z.string().regex(/^[a-f0-9]{64}$/) }),
);

const getImageQueryValidator = zValidator(
  "query",
  z.object({
    size: z.literal("thumbnail").optional(),
    w: z.string().regex(/^\d+$/).pipe(z.coerce.number<string>().int().min(1).max(16383)).optional(),
    q: z.string().regex(/^\d+$/).pipe(z.coerce.number<string>().int().min(1).max(100)).optional(),
  }),
);

export const imagesRoute = new Hono<HonoEnv>()
  // 10MiB制限
  .post("/", bodyLimit({ maxSize: 10 * 1024 * 1024 }), async (c) => {
    const stream = c.req.raw.body;
    if (stream == null) return c.json({ message: "No body" }, 400);
    try {
      const imageId = await saveImage(c.get("userId"), stream);
      return c.json({ id: imageId, url: `/api/images/${imageId}` }, 201);
    } catch (e) {
      if (e instanceof UnsupportedImageTypeError) {
        return c.json({ message: e.message }, 415);
      } else {
        throw e;
      }
    }
  })
  .get("/:id", imageIdParamValidator, getImageQueryValidator, async (c) => {
    const { id } = c.req.valid("param");
    const { w, q, size } = c.req.valid("query");
    const image = await getImage(c.get("userId"), id, size ?? w, q);
    if (image == null) throw new HTTPException(404, { message: "Image not found" });
    if (size === "thumbnail") c.header("Cache-Control", "private, max-age=86400");
    c.header("Content-Type", image.mime);
    return c.body(image.stream, 200);
  });
