import type { Patch } from "./review-diff.ts";
import type { Reference } from "./ai-engine.ts";

const changedLine = /^\[(\d+)\][+-](.*)$/;
const javascriptPath = /\.[cm]?[jt]sx?$/i;
export const maxContextLines = 40;

type ContextRange = { path: string; start: number; end: number };

export function mergeContextReads<T extends ContextRange>(requests: T[]) {
  const sorted = [...requests].sort(
    (a, b) => a.path.localeCompare(b.path) || a.start - b.start || a.end - b.end,
  );
  const reads: (ContextRange & { requests: T[] })[] = [];
  for (const request of sorted) {
    const { path, start, end } = request;
    const last = reads.at(-1);
    if (last?.path === path && start <= last.end + 1 && end - last.start < maxContextLines) {
      last.end = Math.max(last.end, end);
      last.requests.push(request);
    } else reads.push({ path, start, end, requests: [request] });
  }
  return reads;
}

export function canReviewQuickly(patches: Patch[]) {
  if (!patches.length || patches.length > 5) return false;
  let lines = 0;
  let bytes = 0;
  for (const { filename, patch } of patches) {
    if (
      !javascriptPath.test(filename) ||
      /(?:^|\/)(?:migrations|workflows)(?:\/|$)|(?:^|\/)schema\.[^.]+$/i.test(filename) ||
      /^[+-]\s*export\s+(?:declare\s+)?(?:type|interface)\b/m.test(patch)
    )
      return false;
    lines += patch.match(/^[+-]/gm)?.length ?? 0;
    bytes += Buffer.byteLength(patch);
  }
  return lines <= 200 && bytes <= 32_000;
}

export function changeEvidence(patches: Patch[]) {
  const changes = new Map<
    number,
    { path: string; rows: string[]; index: number; start: number; quote: string }
  >();
  for (const { filename, patch } of patches) {
    const rows = patch.split("\n");
    let start = 0;
    for (const [index, row] of rows.entries()) {
      if (row.startsWith("@@ ")) start = index;
      const match = changedLine.exec(row);
      if (match)
        changes.set(Number(match[1]), {
          path: filename,
          rows,
          index,
          start,
          quote: match[2].trim(),
        });
    }
  }
  return {
    quote(id: number, quote: string) {
      const change = changes.get(id);
      if (!change?.quote || change.quote.length > 800) return;
      const expected = change.quote;
      const given = quote.trim();
      if (!given) return;
      if (
        expected === given ||
        (javascriptPath.test(change.path) &&
          expected.endsWith(";") &&
          expected.slice(0, -1).trimEnd() === given)
      )
        return expected;
    },
    snippet(id: number) {
      const change = changes.get(id);
      if (!change) return;
      const { path, rows, index, start } = change;
      const first = Math.max(start, index - 10);
      const excerpt = rows
        .slice(first, index + 11)
        .map((row) => (row.length > 900 ? row.slice(0, 900) + "…行末を省略" : row));
      if (first > start && rows[start].startsWith("@@ ")) excerpt.unshift(rows[start]);
      return { id: `diff-${id}`, path, text: excerpt.join("\n") };
    },
  };
}

export async function nearbyCode(
  patches: Patch[],
  load: (path: string) => Promise<string[] | null>,
): Promise<Reference[]> {
  const result: Reference[] = [];
  let remaining = 8000;
  for (const { filename, providedLines } of patches) {
    if (!providedLines?.length) continue;
    const rows = await load(filename);
    if (!rows) continue;
    const windows: Array<[number, number]> = [];
    for (const [start, end] of providedLines) {
      const from = Math.max(1, start - 10);
      const to = Math.min(rows.length, end + 10, from + 39);
      const previous = windows.at(-1);
      if (previous && from <= previous[1] && to - previous[0] <= 39)
        previous[1] = Math.max(previous[1], to);
      else if (from <= to && windows.length < 3) windows.push([from, to]);
    }
    for (const [from, to] of windows) {
      const text = rows
        .slice(from - 1, to)
        .map((row, index) => `${from + index}: ${row}`)
        .join("\n");
      const ref = { path: filename, from, to, text };
      const bytes = Buffer.byteLength(JSON.stringify(ref));
      if (bytes > remaining) continue;
      remaining -= bytes;
      result.push(ref);
    }
  }
  return result;
}
