import { mkdir, access, constants, rename, rm, open } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileTypeStream } from "file-type";
import { createWriteStream } from "node:fs";
import { logger } from "./logger.js";
import { PassThrough, Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";

const SUPPORTED_MIME_TYPE_EXTS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
} as const;
const isSupportedMimeType = (mime: string): mime is keyof typeof SUPPORTED_MIME_TYPE_EXTS =>
  Object.keys(SUPPORTED_MIME_TYPE_EXTS).includes(mime);
const WEBP_MAX = 16383;

async function findImageWithHash(
  userId: number,
  hash: string,
): Promise<{ path: string; mime: keyof typeof SUPPORTED_MIME_TYPE_EXTS } | null> {
  for (const [mime, ext] of Object.entries(SUPPORTED_MIME_TYPE_EXTS)) {
    const imagePath = `./images/${userId}/${hash}.${ext}`;
    try {
      await access(imagePath, constants.R_OK | constants.W_OK);
      return { path: imagePath, mime: mime as keyof typeof SUPPORTED_MIME_TYPE_EXTS };
    } catch {
      // ファイルが存在しない場合は次
    }
  }
  return null;
}
/**
 *
 * @param userId
 * @param imageId
 * @param width バリデーションはハンドラでやってね
 * @param quality バリデーションはハンドラでやってね
 * @returns
 */
export async function getImage(userId: number, imageId: string, width?: number, quality?: number) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) throw new Error("Invalid image ID");
  try {
    const findResult = await findImageWithHash(userId, imageId);
    if (!findResult) return null;
    const handle = await open(findResult.path, "r");
    const nStream = handle.createReadStream();
    nStream.on("error", (err) => {
      logger.error(`Error reading image file: ${err.message}`);
    });
    const transformer = sharp()
      .autoOrient()
      .resize({
        width: width ?? WEBP_MAX,
        height: WEBP_MAX,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: quality });
    const pathThrough = new PassThrough();
    const stream = Readable.toWeb(pathThrough);
    pipeline(nStream, transformer, pathThrough)
      .catch((e) => {
        pathThrough.destroy(e);
        logger.error(`Error in image processing pipeline`, e);
      })
      .finally(() => {
        handle.close().catch(() => {});
      });

    return { stream: stream as ReadableStream<Uint8Array>, mime: "image/webp" };
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") return null;
    throw e;
  }
}

export async function saveImage(userId: number, stream: ReadableStream) {
  await mkdir(`./images/${userId}`, { recursive: true });
  const typeResult = await fileTypeStream(stream);
  if (!typeResult.fileType || !isSupportedMimeType(typeResult.fileType.mime)) {
    typeResult.cancel().catch(() => {});
    throw new UnsupportedImageTypeError("Unsupported file type");
  }
  const tempId = crypto.randomUUID();
  try {
    const writeStream = createWriteStream(`./images/${userId}/${tempId}`, { flags: "w" });
    const hashStream = createHash("sha256");
    await pipeline(
      typeResult,
      async function* (source: AsyncIterable<Uint8Array>) {
        for await (const chunk of source) {
          hashStream.update(chunk);
          yield chunk;
        }
      },
      writeStream,
    );
    const hash = hashStream.digest("hex");
    await rename(
      `./images/${userId}/${tempId}`,
      `./images/${userId}/${hash}.${SUPPORTED_MIME_TYPE_EXTS[typeResult.fileType.mime]}`,
    );
    return hash;
  } catch (e) {
    logger.error(`Error saving image`, e);
    rm(`./images/${userId}/${tempId}`, { force: true }).catch(() => {});
    throw e;
  }
}

export async function existsImage(userId: number, imageId: string) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) return false;
  try {
    return (await findImageWithHash(userId, imageId)) != null;
  } catch {
    return false;
  }
}

export class UnsupportedImageTypeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedImageTypeError";
  }
}
