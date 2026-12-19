import { createHash, randomInt } from "node:crypto";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";
import sharp from "sharp";
import { afterEach, beforeEach, expect, test } from "vitest";
import { existsImage, getImage, saveImage } from "../src/images.js";

let userId: number;
let userDir: string | undefined;

beforeEach(async () => {
  await mkdir("./images", { recursive: true });
  // 既存画像や別のテストの画像を上書きしないようにする。
  userId = randomInt(1, 2 ** 48 - 1);
  const path = `./images/${userId}`;
  await mkdir(path);
  userDir = path;
});

afterEach(async () => {
  if (userDir) await rm(userDir, { recursive: true, force: true });
  userDir = undefined;
});

function uploadStream(data: Buffer) {
  return new Blob([new Uint8Array(data)]).stream();
}

async function orientedJpeg() {
  return sharp({ create: { width: 12, height: 8, channels: 3, background: "#f00" } })
    .jpeg()
    .withMetadata({ orientation: 6 })
    .toBuffer();
}

test("アップロード時に向きを補正して WebP だけを保存し、指定なしでそのまま配信する", async () => {
  const input = await orientedJpeg();
  const id = await saveImage(userId, uploadStream(input));
  expect(id).toBe(createHash("sha256").update(input).digest("hex"));

  const fileName = `${id}.normalized.webp`;
  expect(await readdir(userDir!)).toEqual([fileName]);
  expect(await existsImage(userId, id)).toBe(true);
  expect(await existsImage(userId + 1, id)).toBe(false);

  const saved = await readFile(`${userDir}/${fileName}`);
  const metadata = await sharp(saved).metadata();
  expect(metadata).toMatchObject({ format: "webp", width: 8, height: 12 });
  expect(metadata.orientation).toBeUndefined();

  const image = await getImage(userId, id);
  expect(image?.mime).toBe("image/webp");
  expect(await buffer(image!.stream)).toEqual(saved);

  expect(await saveImage(userId, uploadStream(input))).toBe(id);
  expect(await readdir(userDir!)).toEqual([fileName]);
});

test("サイズ・品質指定時は保存済み WebP を変換し、キャッシュを作らない", async () => {
  const id = await saveImage(userId, uploadStream(await orientedJpeg()));
  const resized = await getImage(userId, id, 4, 30);
  expect(resized?.mime).toBe("image/webp");
  expect(await sharp(await buffer(resized!.stream)).metadata()).toMatchObject({
    format: "webp",
    width: 4,
    height: 6,
  });
  const qualityOnly = await getImage(userId, id, undefined, 10);
  expect(await sharp(await buffer(qualityOnly!.stream)).metadata()).toMatchObject({
    format: "webp",
    width: 8,
    height: 12,
  });
  expect(await readdir(userDir!)).toEqual([`${id}.normalized.webp`]);
});

test("旧形式の画像も引き続き取得でき、再アップロードしても重複保存しない", async () => {
  const input = await orientedJpeg();
  const id = createHash("sha256").update(input).digest("hex");
  const fileName = `${id}.jpg`;
  await writeFile(`${userDir}/${fileName}`, input);

  expect(await existsImage(userId, id)).toBe(true);
  const image = await getImage(userId, id);
  expect(await sharp(await buffer(image!.stream)).metadata()).toMatchObject({
    format: "webp",
    width: 8,
    height: 12,
  });
  expect(await saveImage(userId, uploadStream(input))).toBe(id);
  expect(await readdir(userDir!)).toEqual([fileName]);
});

test("破損した画像は保存せず、一時ファイルも残さない", async () => {
  const input = (await orientedJpeg()).subarray(0, 40);
  const id = createHash("sha256").update(input).digest("hex");

  await expect(saveImage(userId, uploadStream(input))).rejects.toThrow();
  expect(await existsImage(userId, id)).toBe(false);
  expect(await readdir(userDir!)).toEqual([]);
});
