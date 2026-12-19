import { mkdir, access, constants, rename, rm, open } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileTypeStream } from "file-type";
import { createWriteStream } from "node:fs";
import { logger } from "./logger.js";
import { Readable } from "node:stream";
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
const WEBP_QUALITY = 80;

function normalizedImagePath(userId: number, hash: string) {
  // 旧形式の .webp とは区別する（向き補正済みか判別できないため）。
  return `./images/${userId}/${hash}.normalized.webp`;
}

async function findImageWithHash(
  userId: number,
  hash: string,
): Promise<{ path: string; normalized: boolean } | null> {
  const candidates = [
    { path: normalizedImagePath(userId, hash), normalized: true },
    ...Object.values(SUPPORTED_MIME_TYPE_EXTS).map((ext) => ({
      path: `./images/${userId}/${hash}.${ext}`,
      normalized: false,
    })),
  ];

  for (const candidate of candidates) {
    try {
      await access(candidate.path, constants.R_OK);
      return candidate;
    } catch {
      // ファイルが存在しない場合は次
    }
  }
  return null;
}

function toWebStream(stream: Readable) {
  // Web Stream 側のキューもチャンク数ではなくバイト数で制限する。
  return Readable.toWeb(stream, {
    strategy: {
      highWaterMark: stream.readableHighWaterMark,
      size: (chunk: Uint8Array) => chunk.byteLength,
    },
  }) as ReadableStream<Uint8Array>;
}

function resizeToWebp(image: sharp.Sharp, width?: number, quality?: number) {
  return image
    .resize({
      width: width ?? WEBP_MAX,
      height: WEBP_MAX,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: quality ?? WEBP_QUALITY });
}

/**
 * width、quality のバリデーションはハンドラで行う。
 */
export async function getImage(userId: number, imageId: string, width?: number, quality?: number) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) throw new Error("Invalid image ID");

  try {
    const image = await findImageWithHash(userId, imageId);
    if (!image) return null;

    if (image.normalized && width === undefined && quality === undefined) {
      // 変換済みの画像はデコードせずに直接配信する。
      const handle = await open(image.path, "r");
      const stream = toWebStream(handle.createReadStream());
      return { stream, mime: "image/webp" };
    }

    // サイズ・品質指定時と旧形式の画像だけ変換する。
    // ファイルパスを渡し、sharp に入力全体を Buffer として蓄積させない。
    const transformer = sharp(image.path);
    if (!image.normalized) transformer.autoOrient();
    const stream = toWebStream(resizeToWebp(transformer, width, quality));
    return { stream, mime: "image/webp" };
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
  const inputPath = `./images/${userId}/${tempId}.upload`;
  const outputPath = `./images/${userId}/${tempId}.webp`;

  try {
    const hashStream = createHash("sha256");
    await pipeline(
      typeResult,
      async function* (source: AsyncIterable<Uint8Array>) {
        for await (const chunk of source) {
          hashStream.update(chunk);
          yield chunk;
        }
      },
      createWriteStream(inputPath, { flags: "wx" }),
    );

    // URL / DB の画像 ID は従来どおり変換前のバイト列の SHA-256 とする。
    const hash = hashStream.digest("hex");

    // 既に同一画像がある場合は再変換も追加保存もしない。
    if (await findImageWithHash(userId, hash)) return hash;

    // 入力ファイルを直接読み、補正済み WebP を一時ファイルに書き出す。
    // 変換が完了するまで正式なパスには公開しない。
    await resizeToWebp(sharp(inputPath).autoOrient()).toFile(outputPath);
    await rename(outputPath, normalizedImagePath(userId, hash));
    return hash;
  } catch (e) {
    logger.error("Error saving image", e);
    throw e;
  } finally {
    await Promise.all(
      [inputPath, outputPath].map((path) =>
        rm(path, { force: true }).catch((e) => logger.error("Error removing temporary image", e)),
      ),
    );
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
