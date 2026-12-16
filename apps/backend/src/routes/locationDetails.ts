import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { idParamValidator } from "../utils.js";
import type { HonoEnv } from "../types.js";
import { query, sql } from "../db.js";

export const locationDetailBodyValidator = zValidator(
  "json",
  z.object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
    areaId: z.int().positive(),
  }),
);
interface LocationDetailResult {
  id: number;
  x: number;
  y: number;
  area: {
    id: number;
    name: string;
    image: {
      id: string;
      url: string;
    };
  };
}

export const locationDetailsRoute = new Hono<HonoEnv>()
  .get("/:id", idParamValidator, async (c) => {
    const { id } = c.req.valid("param");
    const userId = c.get("userId");
    type Result = {
      id: number;
      position_x: number;
      position_y: number;
      area_id: number;
      user_id: number;
      area_name: string;
      area_image_id: string;
    };
    const result = query(
      sql`SELECT l.id as id, l.position_x, l.position_y, l.area_id, l.user_id, a.name as area_name, a.image_id as area_image_id
          FROM location_details AS l
          INNER JOIN areas AS a
            ON l.area_id = a.id AND l.user_id = a.user_id
          WHERE l.id = ${id} AND l.user_id = ${userId}`,
    ) as Result[];
    if (result.length === 0) {
      return c.json({ error: "Location detail not found" }, 404);
    }
    return c.json(
      {
        id: result[0].id,
        x: result[0].position_x,
        y: result[0].position_y,
        area: {
          id: result[0].area_id,
          name: result[0].area_name,
          image: {
            id: result[0].area_image_id,
            url: `/api/images/${result[0].area_image_id}`,
          },
        },
      } satisfies LocationDetailResult,
      200,
    );
  })
  .post("/", locationDetailBodyValidator, async (c) => {
    const { x, y, areaId } = c.req.valid("json");
    const userId = c.get("userId");
    const result = query(
      sql`INSERT INTO location_details (position_x, position_y, area_id, user_id) SELECT ${x}, ${y}, ${areaId}, ${userId}
          WHERE EXISTS (SELECT 1 FROM areas WHERE id = ${areaId} AND user_id = ${userId})
          RETURNING id`,
    );
    if (result.length === 0) {
      return c.json({ error: "Bad Area" }, 400);
    }
    const { id } = result[0] as { id: number };
    return c.json({ id }, 201);
  })
  .put("/:id", idParamValidator, locationDetailBodyValidator, async (c) => {
    const { id } = c.req.valid("param");
    const { x, y, areaId } = c.req.valid("json");
    const userId = c.get("userId");
    const result = query(
      sql`UPDATE location_details SET position_x = ${x}, position_y = ${y}, area_id = ${areaId}
          WHERE id = ${id} AND user_id = ${userId} AND EXISTS (SELECT 1 FROM areas WHERE id = ${areaId} AND user_id = ${userId})
          RETURNING id`,
    );
    if (result.length === 0) {
      return c.json({ error: "Location detail not found or bad area" }, 404);
    }
    return c.json({}, 200);
  });
