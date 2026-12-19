import { Hono } from "hono";
import { z } from "zod";
import { zValidator } from "@hono/zod-validator";
import { getImageRef, idParamValidator } from "../utils.js";
import { query, sql } from "../db.js";
import type { HonoEnv } from "../types.js";
import { existsImage, getImage } from "../images.js";
import { suggestItemName } from "../ai.js";

const lostItemBodyValidator = zValidator(
  "json",
  z.object({
    name: z.string().trim().min(1).max(100),
    imageId: z.string().regex(/^[a-f0-9]{64}$/),
    correctLocationDetailId: z.int().positive(),
  }),
);

const imageIdParamValidator = zValidator(
  "param",
  z.object({ imageId: z.string().trim().min(1) }),
);

const foundLocationBodyValidator = zValidator(
  "json",
  z.union([
    z.object({
      locationDetailId: z.int().positive(),
    }),

    z.object({
      x: z.number().min(0).max(1),
      y: z.number().min(0).max(1),
      areaId: z.int().positive(),
    }),
  ]),
);

interface LostItemResult {
  id: number;
  name: string;
  image: { id: string; url: string };
  correctLocationDetail: {
    foundCount: number;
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
  };
  foundLocationDetails: {
    foundCount: number;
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
  }[];
}

export const lostItemsRoute = new Hono<HonoEnv>()
  .get("/", async (c) => {
    const userId = c.get("userId");
    const raw = query(sql`
		WITH l AS (
			SELECT l.id AS lid, l.position_x, l.position_y, a.id AS aid, a.name AS an, a.image_id AS ai, l.user_id
			FROM location_details AS l
			INNER JOIN areas AS a
			ON l.area_id = a.id AND l.user_id = a.user_id
		)
        SELECT i.id, i.name, i.image_id,
		  cl.lid AS clid, cl.position_x AS cpx, cl.position_y AS cpy, fl.lid AS flid, fl.position_x AS fpx, fl.position_y AS fpy,
          cl.aid AS caid, cl.an AS can, cl.ai AS cai, fl.aid AS faid, fl.an AS fan, fl.ai AS fai
        FROM lost_items AS i
        INNER JOIN l AS cl
          ON i.correct_location_detail_id = cl.lid AND i.user_id = cl.user_id
        LEFT JOIN json_each(i.found_location_detail_ids) AS j
        LEFT JOIN l AS fl
		  ON j.value = fl.lid AND i.user_id = fl.user_id
		WHERE i.user_id = ${userId}
		ORDER BY i.id, j.key
		`) as {
      id: number;
      name: string;
      image_id: string;
      clid: number;
      cpx: number;
      cpy: number;
      flid: number | null;
      fpx: number | null;
      fpy: number | null;
      caid: number;
      can: string;
      cai: string;
      faid: number | null;
      fan: string | null;
      fai: string | null;
    }[];
    const formatted = raw.map(
      ({
        id,
        name,
        image_id,
        clid,
        cpx,
        cpy,
        flid,
        fpx,
        fpy,
        caid,
        can,
        cai,
        faid,
        fan,
        fai,
      }) => ({
        id,
        name,
        image: getImageRef(image_id),
        correctLocationDetail: {
          foundCount: 1,
          id: clid,
          x: cpx,
          y: cpy,
          area: { id: caid, name: can, image: getImageRef(cai) },
        },
        foundLocationDetails:
          flid == null
            ? []
            : [
                {
                  foundCount: 1,
                  id: flid,
                  x: fpx!,
                  y: fpy!,
                  area: { id: faid!, name: fan!, image: getImageRef(fai!) },
                },
              ],
      }),
    );
    const lostItems: Record<number, LostItemResult> = {};
    for (const row of formatted) {
      let item = lostItems[row.id];
      if (!item) {
        item = { ...row, foundLocationDetails: [] };
        lostItems[row.id] = item;
      }
      for (const found of row.foundLocationDetails) {
        if (found.id === item.correctLocationDetail.id) {
          item.correctLocationDetail.foundCount++;
        } else {
          const existing = item.foundLocationDetails.find(
            (pin) => pin.id === found.id,
          );
          if (existing) existing.foundCount++;
          else item.foundLocationDetails.push(found);
        }
      }
    }

    return c.json(Object.values(lostItems) satisfies LostItemResult[], 200);
  })
  .post("/", lostItemBodyValidator, async (c) => {
    const { name, imageId, correctLocationDetailId } = c.req.valid("json");
    const userId = c.get("userId");
    if ((await existsImage(userId, imageId)) === false) {
      return c.json({ error: "Image not found" }, 404);
    }
    const result = query(sql`
		INSERT INTO lost_items (name, image_id, correct_location_detail_id, user_id)
		SELECT ${name}, ${imageId}, ${correctLocationDetailId}, ${userId}
		WHERE EXISTS (SELECT 1 FROM location_details WHERE id = ${correctLocationDetailId} AND user_id = ${userId})
		RETURNING id
		`);
    if (result.length === 0) {
      return c.json({ error: "Bad correctLocationDetailId" }, 400);
    }
    return c.json({ id: result[0].id as number }, 201);
  })
  .put("/:id", idParamValidator, lostItemBodyValidator, async (c) => {
    const { id } = c.req.valid("param");
    const { name, imageId, correctLocationDetailId } = c.req.valid("json");
    const userId = c.get("userId");
    if ((await existsImage(userId, imageId)) === false) {
      return c.json({ error: "Image not found" }, 404);
    }
    const result = query(sql`
		UPDATE lost_items
		SET name=${name}, image_id=${imageId}, correct_location_detail_id=${correctLocationDetailId}
		WHERE id=${id} AND user_id=${userId} AND EXISTS (SELECT 1 FROM location_details WHERE id = ${correctLocationDetailId} AND user_id = ${userId})
		RETURNING id
		`);
    if (result.length === 0) {
      return c.json(
        { error: "Lost Item not found Or Bad correctLocationDetailId" },
        404,
      );
    }
    return c.json({}, 200);
  })
  .post(
    "/:id/found-locations",
    idParamValidator,
    foundLocationBodyValidator,
    async (c) => {
      const { id } = c.req.valid("param");
      const body = c.req.valid("json");
      const userId = c.get("userId");
      try {
        query(sql`BEGIN`);
        let locationDetailId: number;
        if ("locationDetailId" in body) {
          locationDetailId = body.locationDetailId;
          const matches = query(sql`
            SELECT 1 FROM lost_items
            WHERE id =${id} AND user_id = ${userId}
            AND(correct_location_detail_id = ${locationDetailId} 
            OR EXISTS ( SELECT 1 FROM json_each(found_location_detail_ids) WHERE value = ${locationDetailId}))
            `);

          if (matches.length === 0) {
            query(sql`ROLLBACK`);
            return c.json(
              { error: "Location is not registered for this item" },
              400,
            );
          }
        } else {
          const { x, y, areaId } = body;

          const [result] = query(sql`
		INSERT INTO location_details (position_x, position_y, area_id, user_id)
		SELECT ${x}, ${y}, ${areaId}, ${userId}
		WHERE EXISTS (SELECT 1 FROM areas WHERE id = ${areaId} AND user_id = ${userId})
		RETURNING id
		`);
          if (result == null) {
            query(sql`ROLLBACK`);
            return c.json({ error: "Bad Area" }, 400);
          }
          locationDetailId = result.id as number;
        }
        const insertResult = query(sql`
		UPDATE lost_items
		SET found_location_detail_ids = json_set(found_location_detail_ids, '$[#]',${locationDetailId})
		WHERE id = ${id} AND user_id = ${userId}
		RETURNING id
		`);
        if (insertResult.length === 0) {
          query(sql`ROLLBACK`);
          return c.json({ error: "Lost Item not found" }, 404);
        }
        query(sql`COMMIT`);
        return c.json({ locationDetailId }, 200);
      } catch (error) {
        query(sql`ROLLBACK`);
        throw error;
      }
    },
  )
  .get("/suggest-name/:imageId", imageIdParamValidator, async (c) => {
    const userId = c.get("userId");
    const { imageId } = c.req.valid("param");
    const results = query(sql`
		SELECT name, image_id FROM lost_items WHERE user_id = ${userId}`).map(
      (row) => ({
        name: row.name as string,
        image_id: row.image_id as string,
      }),
    );
    const imageIdMatchedName = results
      .filter((row) => row.image_id === imageId)
      .map((row) => row.name);
    if (imageIdMatchedName.length > 0) {
      return c.json({ name: imageIdMatchedName[0] }, 200);
    }
    const names = results.map((row) => row.name);
    const image = await getImage(userId, imageId);
    if (image == null) {
      return c.json({ message: "Image not found" }, 404);
    }
    const suggestName = await suggestItemName(image.data, image.mime, names);

    return c.json({ name: suggestName }, 200);
  });
