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

export const imagesRoute = new Hono<HonoEnv>()
  // 10MiB制限
  .post("/", bodyLimit({ maxSize: 10 * 1024 * 1024 }), async (c) => {
    const body = await c.req.arrayBuffer();
    try {
      const imageId = await saveImage(c.get("userId"), body);
      return c.json({ id: imageId, url: `/api/images/${imageId}` }, 201);
    } catch (e) {
      if (e instanceof UnsupportedImageTypeError) {
        return c.json({ message: e.message }, 415);
      } else {
        throw e;
      }
    }
  })
  .get("/:id", imageIdParamValidator, async (c) => {
    const { id } = c.req.valid("param");
    const image = await getImage(c.get("userId"), id);
    if (image == null) throw new HTTPException(404, { message: "Image not found" });
    c.header("Content-Type", image.mime);
    return c.body(image.data, 200);
  });
