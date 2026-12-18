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
    quote(id: number, path: string) {
      const change = changes.get(id);
      if (change?.path === path && change.quote && change.quote.length <= 800) return change.quote;
    },
    snippet(id: number, anchorOnly = false) {
      const change = changes.get(id);
      if (!change) return;
      const { path, rows, index, start } = change;
      if (anchorOnly) return { id: `diff-${id}`, path, text: rows[index] };
      const first = Math.max(start, index - 10);
      const next = rows.findIndex((row, i) => i > index && row.startsWith("@@ "));
      const end = next === -1 ? index + 11 : Math.min(next, index + 11);
      const excerpt = rows
        .slice(first, end)
        .map((row) => (row.length > 900 ? row.slice(0, 900) + "…行末を省略" : row));
      if (first > start && rows[start].startsWith("@@ ")) excerpt.unshift(rows[start]);
      return { id: `diff-${id}`, path, text: excerpt.join("\n") };
    },
  };
}

export function supportingDiffs(paths: Iterable<string>, patches: ReadonlyMap<string, Patch>) {
  let remaining = 12_000;
  const sources: { id: string; path: string; text: string }[] = [];
  for (const path of new Set(paths)) {
    const text = patches.get(path)?.patch;
    if (!text) continue;
    const bytes = Buffer.byteLength(text);
    if (bytes > Math.min(8_000, remaining)) continue;
    remaining -= bytes;
    sources.push({ id: `patch-${sources.length + 1}`, path, text });
  }
  return sources;
}

export const repositoryContractPath =
  /(?:^|\/)(?:docs?|tests?|specs?|__tests__|vendor)\/|\.(?:md|rst|adoc|(?:test|spec)\.[cm]?[jt]sx?)$/i;

export function diffHeadLines(text: string) {
  const spans: [number, number][] = [];
  let line = 0;
  for (const row of text.split("\n")) {
    if (row.startsWith("@@ ")) {
      line = Number(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(row)?.[1] ?? 0);
    } else if (line && /^[ +]/.test(row)) {
      const span = spans.at(-1);
      if (span?.[1] === line - 1) span[1] = line;
      else spans.push([line, line]);
      line++;
    }
  }
  return spans;
}

// Split only numbered, complete references. Retain guards and callers in gaps
// between hunks and keep complete contract references available for citation.
export function compactReferences(
  refs: Reference[],
  provided: Map<string, [number, number][]> = new Map(),
) {
  const output: Reference[] = [];
  for (const ref of refs) {
    const spans = provided.get(ref.path) ?? [];
    if (spans.some(([from, to]) => from <= ref.from && to >= ref.to)) continue;
    const rows = ref.text.split("\n");
    const parts: Reference[] = [];
    if (
      !ref.truncated &&
      rows.length === ref.to - ref.from + 1 &&
      rows.every((row, i) => row.startsWith(`${ref.from + i}: `))
    ) {
      let from = ref.from;
      for (const [start, end] of [...spans].sort(([a], [b]) => a - b)) {
        if (end < from) continue;
        if (start > ref.to) break;
        if (start > from)
          parts.push({
            ...ref,
            from,
            to: start - 1,
            text: rows.slice(from - ref.from, start - ref.from).join("\n"),
          });
        from = Math.max(from, end + 1);
      }
      if (from <= ref.to)
        parts.push({ ...ref, from, text: rows.slice(from - ref.from).join("\n") });
    } else {
      parts.push(ref);
    }
    const selected =
      Buffer.byteLength(JSON.stringify(parts)) <= Buffer.byteLength(JSON.stringify([ref]))
        ? parts
        : [ref];
    output.push(...selected);
    if (!ref.truncated) provided.set(ref.path, [...spans, [ref.from, ref.to]]);
  }
  return output;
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
