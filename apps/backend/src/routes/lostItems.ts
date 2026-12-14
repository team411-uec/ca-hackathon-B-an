import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { notImplemented } from "../error.js";
import { idParamValidator } from "../utils.js";

const lostItemBodyValidator = zValidator(
  "json",
  z.object({
    name: z.string().trim().min(1).max(100),
    imageId: z.string().trim().min(1),
    correctLocationDetailId: z.int().positive(),
  }),
);

const foundLocationBodyValidator = zValidator(
  "json",
  z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    areaId: z.int().positive(),
  }),
);

const imageIdParamValidator = zValidator("param", z.object({ imageId: z.string().trim().min(1) }));

const exampleLostItem = {
  id: 1,
  name: "example lost item",
  image: { id: "example_image_id", url: "/api/images/example_image_id" },
  correctLocationDetail: {
    id: 1,
    x: 0.1,
    y: 0.2,
    area: {
      id: 1,
      name: "example area",
      image: { id: "example_image_id", url: "/api/images/example_image_id" },
    },
  },
  foundLocationDetails: [
    {
      id: 1,
      x: 0.1,
      y: 0.2,
      area: {
        id: 1,
        name: "example area",
        image: { id: "example_image_id", url: "/api/images/example_image_id" },
      },
    },
  ],
};

export const lostItemsRoute = new Hono()
  .get("/", async (c) => {
    return notImplemented(c.json([exampleLostItem], 200));
  })
  .post("/", lostItemBodyValidator, async (c) => {
    return notImplemented(c.json(exampleLostItem, 201));
  })
  .put("/:id", idParamValidator, lostItemBodyValidator, async (c) => {
    return notImplemented(c.json(exampleLostItem, 200));
  })
  .post("/:id/found-locations", idParamValidator, foundLocationBodyValidator, async (c) => {
    return notImplemented(c.json(exampleLostItem, 200));
  })
  .get("/suggest-name/:imageId", imageIdParamValidator, async (c) => {
    return notImplemented(c.json({ name: "example suggested name" }, 200));
  });
