// node --env-file=.env.local .github/scripts/review-local.ts <base> <head> [--grounded|--kimi-only|--quick]
// Only committed files are sent to Sakura. Never post to GitHub.
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { reviewAll } from "./ai-review.ts";
import { reviewTrace } from "./ai-engine.ts";
import { annotate, type Patch } from "./review-diff.ts";
import { excluded, repositoryTools } from "./review-tools.ts";

const [from, to, mode, ...extra] = process.argv.slice(2);
if (
  process.env.CI ||
  process.env.GITHUB_ACTIONS ||
  !from ||
  !to ||
  (mode && !["--grounded", "--kimi-only", "--quick"].includes(mode)) ||
  extra.length
)
  throw new Error(
    "ローカルで review-local.ts <base> <head> [--grounded|--kimi-only|--quick] を指定してください",
  );

function git(...args: string[]) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 32_000_000 });
}
process.chdir(git("rev-parse", "--show-toplevel").trim());
const head = git("rev-parse", "--verify", "--end-of-options", to + "^{commit}").trim();
const base = git(
  "merge-base",
  git("rev-parse", "--verify", "--end-of-options", from + "^{commit}").trim(),
  head,
).trim();
const tree = git("ls-tree", "-rlz", head)
  .split("\0")
  .filter(Boolean)
  .map((entry) => {
    const tab = entry.indexOf("\t");
    const [mode, , sha, size] = entry.slice(0, tab).split(/\s+/);
    return { mode, sha, size: Number(size), path: entry.slice(tab + 1) };
  });
const repo = await repositoryTools(head, async <T>(path: string) => {
  if (path.startsWith("git/trees/")) return { tree, truncated: false } as T;
  const id = path.match(/^git\/blobs\/([0-9a-f]+)$/)?.[1];
  if (!id) throw new Error("Unknown git object");
  return { content: execFileSync("git", ["cat-file", "blob", id]).toString("base64") } as T;
});
const diff = [
  "--literal-pathspecs",
  "diff",
  "--no-ext-diff",
  "--no-textconv",
  "--no-renames",
  base,
  head,
];
const patches: Patch[] = [];
for (const filename of git(...diff, "--name-only", "-z").split("\0")) {
  if (!filename || excluded(filename)) continue;
  const raw = git(...diff, "--", filename);
  const start = raw.search(/^@@ /m);
  if (start >= 0)
    patches.push({
      filename,
      patch: raw.slice(start).replace(/\n$/, ""),
      totalLines: tree.some((f) => f.path === filename) ? undefined : 0,
    });
}
await annotate(patches, repo.fileLines);
const dir = mkdtempSync(join(tmpdir(), "ai-review-"));
console.log("Private trace", dir);
let batch = 0;
function record(event: unknown) {
  appendFileSync(join(dir, "trace.jsonl"), JSON.stringify({ batch, event }) + "\n", {
    mode: 0o600,
  });
}
reviewTrace.subscribe((event) => {
  if (event && typeof event === "object" && "batch" in event && "patches" in event) {
    batch++;
    record({ base, head, patches: event.patches });
  } else record(event);
});
const warnings: string[] = [];
const { comments, batches } = await reviewAll(
  patches,
  repo,
  [],
  warnings,
  { update() {} },
  {
    mode: mode === "--quick" ? "quick" : "grounded",
    kimiOnly: mode === "--kimi-only",
  },
);
record({ comments, batches, warnings });
if (warnings.length) console.warn(warnings);
if (!batches.complete && !batches.partial && (batches.failed || batches.skipped))
  process.exitCode = 1;
