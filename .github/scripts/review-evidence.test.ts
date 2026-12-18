import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewBatches } from "./review-diff.ts";
import {
  canReviewQuickly,
  changeEvidence,
  mergeContextReads,
  nearbyCode,
} from "./review-evidence.ts";

const change = {
  filename: "src/search.ts",
  patch: "@@ -3,2 +3,2 @@\n-  return limit > 0;\n+  return limit >= 0;\n }",
};

test("matches only the exact old or new line associated with an anchor", () => {
  const [batch] = [...reviewBatches([change])];
  const evidence = changeEvidence(batch.patches);
  assert.equal(evidence.quote(1, "return limit > 0;"), "return limit > 0;");
  assert.equal(evidence.quote(2, "return limit >= 0;"), "return limit >= 0;");
  assert.equal(evidence.quote(2, "return limit > 0;"), undefined);
  assert.equal(evidence.quote(2, "limit >= 0"), undefined);
  assert.equal(evidence.quote(2, "return limit  >= 0;"), undefined);
  assert.equal(evidence.quote(20, "return limit >= 0;"), undefined);
  assert.match(evidence.snippet(2)?.text ?? "", /^@@ -3,2 \+3,2 @@/);
});

test("only an omitted final JS or TS semicolon is restored from the actual line", () => {
  const [batch] = [...reviewBatches([change])];
  const evidence = changeEvidence(batch.patches);
  assert.equal(evidence.quote(2, "return limit >= 0"), "return limit >= 0;");
  assert.equal(evidence.quote(2, "return limit > 0"), undefined);
  const sql = changeEvidence(batch.patches.map((fragment) => ({ ...fragment, filename: "x.sql" })));
  assert.equal(sql.quote(2, "return limit >= 0"), undefined);
});

test("routes small JS and TS diffs by file count, change count, and scope", () => {
  assert.equal(canReviewQuickly([change]), true);
  assert.equal(canReviewQuickly(Array.from({ length: 6 }, () => change)), false);
  assert.equal(canReviewQuickly([{ ...change, patch: "+x\n".repeat(201) }]), false);
  assert.equal(canReviewQuickly([{ ...change, patch: "+" + "x".repeat(32_001) }]), false);
  assert.equal(canReviewQuickly([{ ...change, filename: "db/migrations/adjust.ts" }]), false);
  assert.equal(canReviewQuickly([{ ...change, patch: "+export interface NewOptions {}" }]), false);
  assert.equal(canReviewQuickly([{ ...change, filename: "apps/backend/.env" }]), false);
});

test("loads nearby head code with line numbers and a bounded window", async () => {
  const rows = Array.from({ length: 100 }, (_, i) => `line ${i + 1}`);
  const [ref] = await nearbyCode(
    [
      {
        ...change,
        providedLines: [
          [12, 13],
          [17, 18],
        ],
      },
    ],
    async () => rows,
  );
  assert.equal(ref.from, 2);
  assert.equal(ref.to, 28);
  assert.match(ref.text, /^2: line 2\n/);
  assert.match(ref.text, /28: line 28$/);
  const [long] = await nearbyCode([{ ...change, providedLines: [[1, 100]] }], async () => rows);
  assert.equal(long.to, 40);
});

test("merges compatible requests by file and preserves each candidate", () => {
  const later = { path: "src/a.ts", start: 25, end: 55, candidate: 4 };
  const first = { path: "src/a.ts", start: 1, end: 25, candidate: 1 };
  const overlap = { path: "src/a.ts", start: 20, end: 34, candidate: 2 };
  const separate = { path: "src/b.ts", start: 1, end: 25, candidate: 3 };
  assert.deepEqual(mergeContextReads([later, separate, overlap, first]), [
    { path: first.path, start: 1, end: 34, requests: [first, overlap] },
    { path: later.path, start: 25, end: 55, requests: [later] },
    { path: separate.path, start: 1, end: 25, requests: [separate] },
  ]);
});
