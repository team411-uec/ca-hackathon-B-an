import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { notImplemented } from "../error.js";
import { idParamValidator } from "../utils.js";

const areaBodyValidator = zValidator(
  "json",
  z.object({
    name: z.string().trim().min(1).max(100),
    imageId: z.string().trim().min(1),
  }),
);

const exampleArea = {
  id: 1,
  name: "example area",
  image: { id: "example_image_id", url: "/api/images/example_image_id" },
  userId: 2,
};

export const areasRoute = new Hono()
  .get("/", async (c) => {
    return notImplemented(c.json([exampleArea], 200));
  })
  .get("/:id", idParamValidator, async (c) => {
    return notImplemented(c.json(exampleArea, 200));
  })
  .post("/", areaBodyValidator, async (c) => {
    return notImplemented(c.json(exampleArea, 201));
  })
  .put("/:id", idParamValidator, areaBodyValidator, async (c) => {
    return notImplemented(c.json(exampleArea, 200));
  });
