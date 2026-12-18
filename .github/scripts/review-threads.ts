type Comment = { id: string; body: string; author: { login: string } | null };
type Thread = {
  path: string;
  line: number | null;
  isResolved: boolean;
  isOutdated: boolean;
  root: { nodes: Comment[] };
  recent: { nodes: Comment[] };
};
type Page = {
  nodes: Thread[];
  pageInfo: { hasPreviousPage: boolean; startCursor: string };
};

const query = `
  query($pr: ID!, $before: String) {
    node(id: $pr) {
      ... on PullRequest {
        reviewThreads(last: 30, before: $before) {
          pageInfo { hasPreviousPage startCursor }
          nodes {
            path line isResolved isOutdated
            root: comments(first: 1) { nodes { id body author { login } } }
            recent: comments(last: 5) { nodes { id body author { login } } }
          }
        }
      }
    }
  }`;

async function page(pr: string, before?: string): Promise<Page> {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    signal: AbortSignal.timeout(60_000),
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables: { pr, before } }),
  });
  if (!response.ok) throw new Error(`GitHub review threads: HTTP ${response.status}`);
  const { data, errors } = await response.json();
  if (errors?.length || !data?.node?.reviewThreads) throw new Error("レビュー履歴を取得できません");
  return data.node.reviewThreads;
}

function context(thread: Thread, limit: number, omit?: string) {
  const { path, line, isResolved, isOutdated, root, recent } = thread;
  const comments = [
    root.nodes[0],
    ...recent.nodes.filter((c) => c.id !== root.nodes[0].id && c.id !== omit),
  ].map((c) => ({ author: c.author?.login, body: c.body.slice(0, limit) }));
  return { path, line, isResolved, isOutdated, comments };
}

export async function history(pr: string, paths: Set<string>) {
  const threads = await page(pr);
  const result = [];
  let remaining = 12000;
  for (const thread of threads.nodes.reverse()) {
    if (!paths.has(thread.path) || !thread.root.nodes.length) continue;
    const entry = context(thread, 400);
    const bytes = Buffer.byteLength(JSON.stringify(entry));
    if (bytes > remaining) continue;
    remaining -= bytes;
    result.push(entry);
  }
  return result;
}

export async function conversation(pr: string, root: string, command: string) {
  let before: string | undefined;
  do {
    const { nodes, pageInfo } = await page(pr, before);
    const thread = nodes.find((t) => t.root.nodes[0]?.id === root);
    if (thread) return context(thread, 3000, command);
    before = pageInfo.hasPreviousPage ? pageInfo.startCursor : undefined;
  } while (before);
  throw new Error("返信先のスレッドが見つかりません");
}
