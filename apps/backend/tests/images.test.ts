import { mkdir, rm, writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { Hono } from "hono";
import sharp from "sharp";
import { expect, test } from "vitest";
import { imagesRoute } from "../src/routes/images.js";
import type { HonoEnv } from "../src/types.js";

test("サムネイルは正方形、幅指定は縦横比を維持してWebPを返す", async () => {
  const userId = -randomInt(1, 2 ** 40);
  const directory = `./images/${userId}`;
  const id = "a".repeat(64);
  const app = new Hono<HonoEnv>();
  app.use(async (c, next) => {
    c.set("userId", userId);
    await next();
  });
  app.route("/", imagesRoute);
  await mkdir("./images", { recursive: true });
  await mkdir(directory);
  try {
    const data = await sharp({
      create: { width: 640, height: 480, channels: 3, background: "red" },
    })
      .webp()
      .toBuffer();
    await writeFile(`${directory}/${id}.webp`, data);
    for (const [query, width, height] of [
      ["?size=thumbnail", 96, 96],
      ["?w=96&q=70", 96, 72],
      ["", 640, 480],
    ] as const) {
      const response = await app.request(`/${id}${query}`);
      expect(response.headers.get("Content-Type")).toBe("image/webp");
      const image = Buffer.from(await response.arrayBuffer());
      expect(await sharp(image).metadata()).toMatchObject({ width, height, format: "webp" });
      if (query === "?size=thumbnail") expect(image.length).toBeLessThan(data.length);
    }
  } finally {
    await rm(directory, { recursive: true });
  }
});
