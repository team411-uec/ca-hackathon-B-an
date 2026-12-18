import { readFile, mkdir, writeFile, access, constants } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";

const SUPPORTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function getImage(userId: number, imageId: string) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) throw new Error("Invalid image ID");

  try {
    const buf = await readFile(`./images/${userId}/${imageId}`);
    const type = await fileTypeFromBuffer(buf);
    return { data: buf, mime: type?.mime ?? "application/octet-stream" };
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") return null;
    throw e;
  }
}

export async function saveImage(userId: number, data: Buffer | ArrayBuffer) {
  if (data instanceof ArrayBuffer) data = Buffer.from(data);

  const type = await fileTypeFromBuffer(data);
  if (!type) throw new UnsupportedImageTypeError("Unknown file type");
  if (!SUPPORTED_MIME_TYPES.includes(type.mime))
    throw new UnsupportedImageTypeError("Unsupported file type");

  const hash = createHash("sha256").update(data).digest("hex");
  await mkdir(`./images/${userId}`, { recursive: true });
  await writeFile(`./images/${userId}/${hash}`, data);
  return hash;
}

export async function existsImage(userId: number, imageId: string) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) return false;
  try {
    await access(`./images/${userId}/${imageId}`, constants.R_OK | constants.W_OK);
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
