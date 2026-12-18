import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { query, sql } from "../db.js";
import type { HonoEnv } from "../types.js";
import { idParamValidator } from "../utils.js";
import { HTTPException } from "hono/http-exception";
import { getImage } from "../images.js";

const areaBodyValidator = zValidator(
  "json",
  z.object({
    name: z.string().trim().min(1).max(100),
    imageId: z.string().regex(/^[a-f0-9]{64}$/),
  }),
);

const areaRowSchema = z.object({
  id: z.number(),
  name: z.string(),
  image_id: z.string(),
});

function toAreaResponse(row: unknown) {
  const { id, name, image_id: imageId } = areaRowSchema.parse(row);
  return { id, name, image: { id: imageId, url: `/api/images/${imageId}` } };
}

export const areasRoute = new Hono<HonoEnv>()
  .get("/", (c) => {
    const userId = c.get("userId");
    const areas = query(sql`
      SELECT id, name, image_id
      FROM areas
      WHERE user_id = ${userId}
      ORDER BY id
      `);
    return c.json(areas.map(toAreaResponse), 200);
  })
  .get("/:id", idParamValidator, (c) => {
    const { id } = c.req.valid("param");
    const userId = c.get("userId");
    const [area] = query(sql`
      SELECT id, name, image_id
      FROM areas
      WHERE id = ${id} AND user_id = ${userId}
      `);

    if (!area) throw new HTTPException(404, { message: "Area not found" });
    return c.json(toAreaResponse(area), 200);
  })

  .post("/", areaBodyValidator, async (c) => {
    const { name, imageId } = c.req.valid("json");
    const userId = c.get("userId");

    if ((await getImage(userId, imageId)) === null) {
      throw new HTTPException(404, { message: "Image not found" });
    }

    const [area] = query(sql`
      INSERT INTO areas (name, image_id, user_id)
      VALUES (${name}, ${imageId}, ${userId})
      RETURNING id, name, image_id
      `);
    return c.json(toAreaResponse(area), 201);
  })
  .put("/:id", idParamValidator, areaBodyValidator, async (c) => {
    const { id } = c.req.valid("param");
    const { name, imageId } = c.req.valid("json");
    const userId = c.get("userId");

    if ((await getImage(userId, imageId)) === null) {
      throw new HTTPException(404, { message: "Image not found" });
    }

    const [area] = query(sql`
      UPDATE areas
      SET name = ${name}, image_id = ${imageId}
      WHERE id = ${id} AND user_id = ${userId}
      RETURNING id, name, image_id
    `);

    if (!area) throw new HTTPException(404, { message: "Area not found" });
    return c.json(toAreaResponse(area), 200);
  });
