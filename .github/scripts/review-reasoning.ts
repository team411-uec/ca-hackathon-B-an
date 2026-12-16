// gh run view <run-id> --log | node --env-file=.env.local .github/scripts/review-reasoning.ts
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { createInterface } from "node:readline";

const purpose = "ai-review/reasoning/v1";
const marker = "AI_REVIEW_ENCRYPTED ";
const chunkSize = 4096;

function key(salt: Buffer) {
  const token = process.env.SAKURA_AI_ENGINE_API_KEY;
  if (!token) throw new Error("SAKURA_AI_ENGINE_API_KEY が未設定です");
  return hkdfSync("sha256", token, salt, purpose, 16);
}

// Authenticate a whole response before splitting it into log-sized lines.
export function encryptReasoning(model: string, phase: string, reasoning: string) {
  const context = {
    version: 1,
    repository: process.env.GITHUB_REPOSITORY,
    run: process.env.GITHUB_RUN_ID,
    attempt: process.env.GITHUB_RUN_ATTEMPT,
    model,
    phase,
  };
  const aad = Buffer.from(JSON.stringify(context));
  const salt = randomBytes(32);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-128-gcm", key(salt), iv, { authTagLength: 16 });
  cipher.setAAD(aad);
  const ciphertext = Buffer.concat([cipher.update(reasoning, "utf8"), cipher.final()]);
  const sealed = Buffer.concat([salt, iv, cipher.getAuthTag(), ciphertext]);
  const record = aad.toString("base64") + "." + sealed.toString("base64");
  const total = Math.ceil(record.length / chunkSize);
  return Array.from(
    { length: total },
    (_, i) =>
      marker + (i + 1) + "/" + total + " " + record.slice(i * chunkSize, (i + 1) * chunkSize),
  );
}

function decrypt(record: string) {
  const fields = record.split(".");
  if (fields.length !== 2) throw new Error();
  const [aad, sealed] = fields.map((value) => Buffer.from(value, "base64"));
  if (
    aad.toString("base64") !== fields[0] ||
    sealed.toString("base64") !== fields[1] ||
    sealed.length < 60
  )
    throw new Error();
  const decipher = createDecipheriv(
    "aes-128-gcm",
    key(sealed.subarray(0, 32)),
    sealed.subarray(32, 44),
    { authTagLength: 16 },
  );
  decipher.setAAD(aad);
  decipher.setAuthTag(sealed.subarray(44, 60));
  const plaintext = Buffer.concat([decipher.update(sealed.subarray(60)), decipher.final()]);
  const context = JSON.parse(aad.toString("utf8"));
  if (context.version !== 1) throw new Error();
  return { ...context, reasoning: plaintext.toString("utf8") };
}

async function readLog() {
  if (process.env.GITHUB_ACTIONS) throw new Error("復号はローカルで実行してください");
  if (!process.env.SAKURA_AI_ENGINE_API_KEY)
    throw new Error("SAKURA_AI_ENGINE_API_KEY が未設定です");
  let total = 0;
  let decoded = 0;
  const chunks: string[] = [];
  for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const pos = line.indexOf(marker);
    if (pos < 0) continue;
    // gh run view prepends job, step and timestamp to each line.
    const match = /^(\d+)\/(\d+) ([A-Za-z0-9+/=.]+)$/.exec(
      line.slice(pos + marker.length).trimEnd(),
    );
    if (!match || Number(match[1]) !== chunks.length + 1)
      throw new Error("ログの断片が不足または順序不正です");
    if (!chunks.length) total = Number(match[2]);
    if (total !== Number(match[2]) || !total) throw new Error("ログの断片数が不正です");
    chunks.push(match[3]);
    if (chunks.length === total) {
      try {
        console.log(JSON.stringify(decrypt(chunks.join(""))));
      } catch {
        throw new Error("復号に失敗しました。実行時のAPIキーとログの完全性を確認してください");
      }
      decoded++;
      chunks.length = 0;
    }
  }
  if (chunks.length) throw new Error("暗号化ログが途中で切れています");
  if (!decoded) throw new Error("暗号化された推論ログがありません");
}

if (import.meta.main) {
  try {
    await readLog();
  } catch (error) {
    console.error(error instanceof Error ? error.message : "復号に失敗しました");
    process.exitCode = 1;
  }
}
