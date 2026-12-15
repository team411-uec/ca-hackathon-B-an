import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileTypeFromBuffer } from "file-type";

const SUPPORTED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function getImage(userId: number, imageId: string) {
  if (!/^[a-f0-9]{64}$/.test(imageId)) throw new Error("Invalid image ID");

  try {
    return await readFile(`./images/${userId}/${imageId}`);
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") return null;
    throw e;
  }
}

export async function saveImage(userId: number, data: Buffer | ArrayBuffer) {
  if (data instanceof ArrayBuffer) data = Buffer.from(data);

  const type = await fileTypeFromBuffer(data);
  if (!type) throw new Error("Unknown file type");
  if (!SUPPORTED_MIME_TYPES.includes(type.mime)) throw new Error("Unsupported file type");

  const hash = createHash("sha256").update(data).digest("hex");
  await mkdir(`./images/${userId}`, { recursive: true });
  await writeFile(`./images/${userId}/${hash}`, data);
  return hash;
}
