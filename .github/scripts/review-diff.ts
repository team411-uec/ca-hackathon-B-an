export type Patch = {
  filename: string;
  patch: string;
  totalLines?: number | null;
  providedLines?: [number, number][];
};
export type Anchor = { path: string; line: number; side: "LEFT" | "RIGHT" };
export type Batch = { patches: Patch[]; anchors: Map<number, Anchor> };

// Bound a single model input, not the amount of the PR that gets reviewed.
const batchBytes = 180_000;

export function* reviewBatches(files: Patch[]): Generator<Batch> {
  let batch: Batch = { patches: [], anchors: new Map() };
  let size = 0;
  for (const { filename, patch, totalLines } of files) {
    const lines = patch.split("\n");
    const fileBytes = Buffer.byteLength(JSON.stringify({ filename, patch })) + 1;
    // Prefer whole files so related hunks stay together.
    if (batch.anchors.size && size + fileBytes + lines.length * 7 > batchBytes) {
      yield batch;
      batch = { patches: [], anchors: new Map() };
      size = 0;
    }
    let left = 0;
    let right = 0;
    let part: string[] = [];
    let providedLines: [number, number][] = [];
    function flush() {
      if (part.length)
        batch.patches.push({ filename, totalLines, providedLines, patch: part.join("\n") });
      part = [];
      providedLines = [];
    }
    const overhead =
      Buffer.byteLength(JSON.stringify({ filename, totalLines, providedLines, patch: "" })) + 1;
    size += overhead;
    for (const line of lines) {
      const hunk = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
      let anchor: Anchor | undefined;
      if (hunk) {
        left = Number(hunk[1]);
        right = Number(hunk[2]);
      } else if (line.startsWith(" ")) {
        left++;
        right++;
      } else if (line.startsWith("+")) {
        anchor = { path: filename, line: right++, side: "RIGHT" };
      } else if (line.startsWith("-")) {
        anchor = { path: filename, line: left++, side: "LEFT" };
      }

      // Split exceptionally long lines without advancing their GitHub line number.
      const pieces =
        line.length > 25000
          ? line
              .slice(1)
              .match(/.{1,25000}/gsu)!
              .map((piece) => line[0] + piece)
          : [line];
      for (const piece of pieces) {
        // A fragment of a long line is not a complete line of context.
        const headLine = pieces.length === 1 && /^[ +]/.test(line) ? right - 1 : undefined;
        const bytes = Buffer.byteLength(JSON.stringify(piece)) + (anchor ? 7 : 0);
        if (size + bytes + 26 > batchBytes) {
          flush();
          if (batch.anchors.size) yield batch;
          batch = { patches: [], anchors: new Map() };
          size = overhead;
        }
        if (headLine !== undefined) {
          const last = providedLines.at(-1);
          if (last && last[1] + 1 === headLine) last[1] = headLine;
          else {
            providedLines.push([headLine, headLine]);
            size += 26;
          }
        }
        const id = batch.anchors.size + 1;
        if (anchor) batch.anchors.set(id, anchor);
        part.push(anchor ? `[${id}]${piece}` : piece);
        size += bytes;
      }
    }
    flush();
  }
  if (batch.anchors.size) yield batch;
}

// Fill small gaps between hunks from the same head blob. Keep the original
// added/deleted lines and their anchor IDs, and extend only trailing context.
function fillGaps(patch: string, rows: string[]) {
  const hunks = patch.split(/\n(?=@@ )/);
  const header = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;
  for (let i = 0; i + 1 < hunks.length; i++) {
    const current = header.exec(hunks[i]);
    const next = header.exec(hunks[i + 1]);
    if (!current || !next || next[4] === "0") continue;
    const left = Number(current[2] ?? 1);
    const right = Number(current[4] ?? 1);
    const start = Number(current[3]) + right;
    const gap = Number(next[3]) - start;
    if (!right || gap < 1 || gap > 10 || Number(next[3]) > rows.length) continue;
    const context = rows
      .slice(start - 1, start - 1 + gap)
      .map((line) => " " + line)
      .join("\n");
    if (Buffer.byteLength(context) > 2000) continue;
    const extended = `@@ -${current[1]},${left + gap} +${current[3]},${right + gap} @@`;
    hunks[i] = hunks[i].replace(header, extended) + "\n" + context;
  }
  return hunks.join("\n");
}

export async function annotate(patches: Patch[], load: (path: string) => Promise<string[] | null>) {
  for (let i = 0; i < patches.length; i += 6) {
    await Promise.all(
      patches.slice(i, i + 6).map(async (patch) => {
        if (patch.totalLines === 0) return;
        const rows = await load(patch.filename);
        patch.totalLines = rows?.length ?? null;
        if (rows) patch.patch = fillGaps(patch.patch, rows);
      }),
    );
  }
}
