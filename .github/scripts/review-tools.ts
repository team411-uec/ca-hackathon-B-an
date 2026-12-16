type TreeEntry = { path: string; mode: string; sha: string; size: number };
export type ToolCall = { name: string; arguments: string };
type Get = <T>(path: string) => Promise<T>;

export function excluded(path: string) {
  return /(^|\/)(\.env[^/]+|pnpm-lock\.yaml|\.npmrc|\.netrc|\.ssh|\.aws|credentials|secrets?)([./]|$)|\.(pem|key|p12|pfx)$/i.test(
    path,
  );
}

function tool(name: string, description: string, properties: object, required: string[]) {
  return {
    type: "function",
    function: {
      name,
      description,
      parameters: { type: "object", properties, required, additionalProperties: false },
    },
  };
}

const prefix = { type: "string", description: "リポジトリ相対パスの接頭辞。全体は空文字" };
export const tools = [
  tool("list_files", "参照可能なファイルの一覧を取得", { prefix }, []),
  tool(
    "search_code",
    "大文字小文字を区別して文字列を検索。正規表現は不可",
    { query: { type: "string" }, prefix },
    ["query"],
  ),
  tool(
    "read_file",
    "指定ファイルを行番号付きで読む。startは1始まり",
    { path: { type: "string" }, start: { type: "integer", minimum: 1 } },
    ["path"],
  ),
];

export async function repositoryTools(sha: string, get: Get) {
  const { tree, truncated } = await get<{ tree: TreeEntry[]; truncated: boolean }>(
    `git/trees/${sha}?recursive=1`,
  );
  const files = new Map<string, string>();
  let remaining = 8_000_000;
  let partial = truncated;
  for (const file of tree) {
    if (
      !["100644", "100755"].includes(file.mode) ||
      excluded(file.path) ||
      (!/(?:^|\/)\.env$/.test(file.path) &&
        !/\.(?:[cm]?[jt]sx?|sql|css|html|json|ya?ml|md|txt)$/i.test(file.path))
    )
      continue;
    if (file.size > Math.min(remaining, 300_000) || files.size >= 300) {
      partial = true;
      continue;
    }
    remaining -= file.size;
    files.set(file.path, file.sha);
  }

  // Resolve only blob IDs from the PR tree, never paths supplied by the model.
  const cache = new Map<string, Promise<string[]>>();
  async function load(id: string) {
    const blob = await get<{ content: string }>(`git/blobs/${id}`);
    const text = Buffer.from(blob.content, "base64").toString("utf8");
    return text.includes("\0") ? [] : text.split(/\r?\n/);
  }
  function lines(id: string) {
    if (!cache.has(id)) cache.set(id, load(id));
    return cache.get(id)!;
  }

  return async (call: ToolCall) => {
    let args;
    try {
      args = JSON.parse(call.arguments);
    } catch {
      return "引数はJSONオブジェクトで指定してください";
    }
    const { prefix = "", query, path, start = 1 } = args ?? {};
    if (typeof prefix !== "string") return "prefix が不正です";
    const output: string[] = [];
    let bytes = 0;
    function add(line: string) {
      bytes += Buffer.byteLength(line) + 1;
      if (bytes > 6000) {
        output.push("…結果を省略");
        return false;
      }
      output.push(line);
      return true;
    }
    if (call.name === "read_file") {
      const id = files.get(path);
      if (!id || !Number.isSafeInteger(start) || start < 1)
        return "参照できないパスまたは行番号です";
      const content = await lines(id);
      for (let i = start - 1; i < content.length; i++) {
        if (!add(`${i + 1}: ${content[i].slice(0, 600)}`)) break;
      }
    } else if (call.name === "list_files" || call.name === "search_code") {
      const entries = [...files].filter(([name]) => name.startsWith(prefix));
      if (call.name === "list_files") {
        for (const [name] of entries) if (!add(name)) break;
      } else {
        if (typeof query !== "string" || !query.trim() || query.length > 256)
          return "検索文字列は1〜256文字で指定してください";
        // Limit concurrent GitHub requests and stop once the result window fills.
        outer: for (let i = 0; i < entries.length; i += 6) {
          const batch = entries.slice(i, i + 6);
          const contents = await Promise.all(batch.map(([, id]) => lines(id)));
          for (const [j, [name]] of batch.entries()) {
            for (const [index, line] of contents[j].entries()) {
              const at = line.indexOf(query);
              if (at < 0) continue;
              const snippet = line.slice(Math.max(0, at - 150), at + 400);
              if (!add(`${name}:${index + 1}: ${snippet}`)) break outer;
            }
          }
        }
      }
      if (partial) output.push("容量制限により一部のファイルは対象外");
    } else return "未対応のツールです";
    return output.join("\n") || "該当なし";
  };
}
