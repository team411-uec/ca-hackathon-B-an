import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { notImplemented } from "../error.js";
import { idParamValidator } from "../utils.js";

export const locationDetailBodyValidator = zValidator(
  "json",
  z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    areaId: z.int().positive(),
  }),
);

const exampleLocationDetail = {
  id: 1,
  x: 0.1,
  y: 0.2,
  area: {
    id: 1,
    name: "example area",
    image: { id: "example_image_id", url: "/api/images/example_image_id" },
  },
};

export const locationDetailsRoute = new Hono()
  .get("/:id", idParamValidator, async (c) => {
    return notImplemented(c.json(exampleLocationDetail, 200));
  })
  .post("/", locationDetailBodyValidator, async (c) => {
    return notImplemented(c.json(exampleLocationDetail, 201));
  })
  .put("/:id", idParamValidator, locationDetailBodyValidator, async (c) => {
    return notImplemented(c.json(exampleLocationDetail, 200));
  });
