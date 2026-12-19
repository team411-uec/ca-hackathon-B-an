import { mkdir, access, constants, rename, rm, open } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileTypeStream } from "file-type";
import { createWriteStream } from "node:fs";
import { logger } from "./logger.js";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import sharp from "sharp";

const SUPPORTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
const WEBP_MAX = 16383;
const WEBP_QUALITY = 80;

function imagePath(userId: number, hash: string) {
  return `./images/${userId}/${hash}.webp`;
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

function resizeToWebp(
  image: ReturnType<typeof sharp>,
  width?: number | "thumbnail",
  quality?: number,
) {
  const thumbnail = width === "thumbnail";
  return image
    .resize({
      width: thumbnail ? 96 : (width ?? WEBP_MAX),
      height: thumbnail ? 96 : WEBP_MAX,
      fit: thumbnail ? "cover" : "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: quality ?? WEBP_QUALITY });
}

/**
 * width、quality のバリデーションはハンドラで行う。
 */
export async function getImage(
  userId: number,
  imageId: string,
  width?: number | "thumbnail",
  quality?: number,
) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) throw new Error("Invalid image ID");

  try {
    const path = imagePath(userId, imageId);

    if (width === undefined && quality === undefined) {
      // 変換済みの画像はデコードせずに直接配信する。
      const handle = await open(path, "r");
      const stream = toWebStream(handle.createReadStream());
      return { stream, mime: "image/webp" };
    }

    // サイズ・品質指定時だけ変換する。
    // ファイルパスを渡し、sharp に入力全体を Buffer として蓄積させない。
    await access(path, constants.R_OK);
    const stream = toWebStream(resizeToWebp(sharp(path), width, quality));
    return { stream, mime: "image/webp" };
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") return null;
    throw e;
  }
}

export async function saveImage(userId: number, stream: ReadableStream) {
  await mkdir(`./images/${userId}`, { recursive: true });
  const typeResult = await fileTypeStream(stream);
  if (!typeResult.fileType || !SUPPORTED_MIME_TYPES.includes(typeResult.fileType.mime)) {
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
    if (await existsImage(userId, hash)) return hash;

    // 入力ファイルを直接読み、補正済み WebP を一時ファイルに書き出す。
    // 変換が完了するまで正式なパスには公開しない。
    await resizeToWebp(sharp(inputPath).autoOrient()).toFile(outputPath);
    await rename(outputPath, imagePath(userId, hash));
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
    await access(imagePath(userId, imageId), constants.R_OK);
    return true;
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
