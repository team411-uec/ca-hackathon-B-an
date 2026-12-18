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

test("takes the exact old or new quote only from the specified changed file", () => {
  const [batch] = [...reviewBatches([change])];
  const evidence = changeEvidence(batch.patches);
  assert.equal(evidence.quote(1, change.filename), "return limit > 0;");
  assert.equal(evidence.quote(2, change.filename), "return limit >= 0;");
  assert.equal(evidence.quote(2, "ci.yml"), undefined);
  assert.equal(evidence.quote(20, change.filename), undefined);
  assert.match(evidence.snippet(2)?.text ?? "", /^@@ -3,2 \+3,2 @@/);
});

test("keeps snippets inside the hunk associated with the changed line", () => {
  const [batch] = [
    ...reviewBatches([{ ...change, patch: change.patch + "\n@@ -40,1 +40,1 @@\n-old\n+new" }]),
  ];
  const evidence = changeEvidence(batch.patches);
  assert.doesNotMatch(evidence.snippet(2)?.text ?? "", /@@ -40/);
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
