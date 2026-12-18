import { posix } from "node:path";
import { repositoryContractPath } from "./review-evidence.ts";

const javascriptPath = /\.[cm]?[jt]sx?$/i;
const sqlTableReference =
  /\b(?:FROM|JOIN|INTO|UPDATE|(?:CREATE|ALTER|DROP)\s+TABLE(?:\s+IF\s+(?:NOT\s+)?EXISTS)?)\s+["`\[]?([a-z_]\w*)/gi;
const databaseContractTerms =
  /\b(?:SQL|SQLite\d*|Postgres(?:QL)?|MySQL|MariaDB|DB|database|dbmate|schema|migrat\w*|rollback|table|DDL|ALTER|DROP)\b|マイグレーション|ロールバック|テーブル|スキーマ|移行|データベース/i;

type TreeEntry = { path: string; mode: string; sha: string; size: number };
export type ToolCall = { name: string; arguments: string };
export type ToolResult = {
  text: string;
  status: "ok" | "empty" | "invalid" | "repeat" | "limit";
  path?: string;
  from?: number;
  to?: number;
  truncated?: boolean;
  matches?: number;
  hits?: { path: string; line: number }[];
  cached?: boolean;
};
type Get = <T>(path: string) => Promise<T>;

export function excluded(path: string) {
  return /(^|\/)(\.env[^/]+|pnpm-lock\.yaml|\.npmrc|\.netrc|\.ssh|\.aws|credentials|secrets?)([./]|$)|\.(pem|key|p12|pfx)$/i.test(
    path,
  );
}

export function tool(name: string, description: string, properties: object, required: string[]) {
  return {
    type: "function",
    function: {
      name,
      description,
      parameters: { type: "object", properties, required, additionalProperties: false },
    },
  };
}

export const toolBytes = 6000;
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

// Ignore key order and omitted defaults when comparing calls.
export function toolKey(call: ToolCall) {
  try {
    const { path, start = 1, end, prefix = "", query } = JSON.parse(call.arguments);
    if (call.name === "list_files") return JSON.stringify([call.name, prefix]);
    if (call.name === "read_file") return JSON.stringify([call.name, path, start, end]);
    if (call.name === "search_code") return JSON.stringify([call.name, query, prefix]);
  } catch {
    /* Invalid arguments are handled by the tool itself. */
  }
  return JSON.stringify([call.name, call.arguments]);
}

export async function repositoryTools(sha: string, get: Get) {
  const { tree, truncated } = await get<{ tree: TreeEntry[]; truncated: boolean }>(
    `git/trees/${sha}?recursive=1`,
  );
  const files = new Map<string, string>();
  const smallModules = new Set<string>();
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
    if (file.size <= 32_000 && javascriptPath.test(file.path)) smallModules.add(file.path);
  }

  // Resolve only blob IDs from the PR tree, never paths supplied by the model.
  const cache = new Map<string, Promise<string[]>>();
  async function load(id: string) {
    const blob = await get<{ content: string }>(`git/blobs/${id}`);
    const text = Buffer.from(blob.content, "base64").toString("utf8");
    if (!text || text.includes("\0")) return [];
    const rows = text.split(/\r?\n/);
    if (rows.at(-1) === "") rows.pop();
    return rows;
  }
  function lines(id: string) {
    if (!cache.has(id)) {
      cache.set(
        id,
        load(id).catch((error) => {
          cache.delete(id);
          throw error;
        }),
      );
    }
    return cache.get(id)!;
  }

  async function execute(call: ToolCall, signal?: AbortSignal): Promise<ToolResult> {
    const invalid = (text: string): ToolResult => ({ status: "invalid", text });
    let args;
    try {
      args = JSON.parse(call.arguments);
    } catch {
      return invalid("引数はJSONオブジェクトで指定してください");
    }
    const { prefix = "", query, path, start = 1, end } = args ?? {};
    if (typeof prefix !== "string") return invalid("prefix が不正です");
    const output: string[] = [];
    let bytes = 0;
    let clipped = false;
    function add(line: string) {
      bytes += Buffer.byteLength(line) + 1;
      if (bytes > toolBytes) {
        clipped = true;
        output.push("…結果を省略");
        return false;
      }
      output.push(line);
      return true;
    }
    if (call.name === "read_file") {
      const id = files.get(path);
      if (
        !id ||
        !Number.isSafeInteger(start) ||
        start < 1 ||
        (end !== undefined && (!Number.isSafeInteger(end) || end < start))
      )
        return invalid("参照できないパスまたは行番号です");
      const content = await lines(id);
      signal?.throwIfAborted();
      let last = start - 1;
      for (let i = start - 1; i < Math.min(content.length, end ?? Infinity); i++) {
        const line = content[i];
        if (!add(`${i + 1}: ${line.length > 600 ? line.slice(0, 600) + "…行末を省略" : line}`))
          break;
        if (line.length > 600) clipped = true;
        last = i + 1;
      }
      return {
        text: output.join("\n") || "該当なし",
        status: last >= start ? "ok" : "empty",
        path,
        from: start,
        to: last >= start ? last : undefined,
        truncated: clipped,
      };
    } else if (call.name === "list_files" || call.name === "search_code") {
      const hits: { path: string; line: number }[] = [];
      const entries = [...files].filter(([name]) => name.startsWith(prefix));
      if (call.name === "list_files") {
        for (const [name] of entries) if (!add(name)) break;
      } else {
        if (typeof query !== "string" || !query.trim() || query.length > 256)
          return invalid("検索文字列は1〜256文字で指定してください");
        // Limit concurrent GitHub requests and stop once the result window fills.
        outer: for (let i = 0; i < entries.length; i += 6) {
          signal?.throwIfAborted();
          const batch = entries.slice(i, i + 6);
          const contents = await Promise.all(batch.map(([, id]) => lines(id)));
          signal?.throwIfAborted();
          for (const [j, [name]] of batch.entries()) {
            for (const [index, line] of contents[j].entries()) {
              const at = line.indexOf(query);
              if (at < 0) continue;
              const snippet = line.slice(Math.max(0, at - 150), at + 400);
              if (!add(`${name}:${index + 1}: ${snippet}`)) break outer;
              hits.push({ path: name, line: index + 1 });
            }
          }
        }
      }
      const matches = output.length - Number(clipped);
      if (partial) output.push("容量制限により一部のファイルは対象外");
      return {
        text: output.join("\n") || "該当なし",
        status: matches ? "ok" : "empty",
        matches,
        hits: hits.length ? hits : undefined,
        truncated: clipped || partial,
      };
    } else return invalid("未対応のツールです");
  }

  // All models in this run read the same immutable commit.
  const answers = new Map<string, Promise<ToolResult>>();
  async function run(call: ToolCall, signal?: AbortSignal): Promise<ToolResult> {
    signal?.throwIfAborted();
    const key = toolKey(call);
    const cached = answers.get(key);
    if (cached) return { ...(await cached), cached: true };
    if (signal) {
      // An interrupted search must not interrupt another reviewer using the same tree.
      const result = await execute(call, signal);
      if (!answers.has(key)) answers.set(key, Promise.resolve(result));
      return result;
    }
    const result = execute(call).catch((error) => {
      answers.delete(key);
      throw error;
    });
    answers.set(key, result);
    return result;
  }
  async function fileLines(path: string) {
    const id = files.get(path);
    if (!id) return null;
    try {
      return await lines(id);
    } catch {
      return null;
    }
  }

  let databaseContracts: ReturnType<typeof scanDatabaseContracts> | undefined;
  function databaseContractSources() {
    return (databaseContracts ??= scanDatabaseContracts());
  }

  async function scanDatabaseContracts() {
    const documents = tree.filter(
      ({ path, mode }) => ["100644", "100755"].includes(mode) && repositoryContractPath.test(path),
    );
    // If any eligible document is unavailable or the small scan would be incomplete,
    // leave the candidate in the ordinary verification flow.
    if (
      partial ||
      documents.length > 8 ||
      documents.reduce((size, document) => size + document.size, 0) > 32_000 ||
      documents.some(({ path }) => !files.has(path))
    )
      return;
    const content = await Promise.all(documents.map(({ path }) => fileLines(path)));
    if (content.some((rows) => rows === null)) return;
    const paths: string[] = [];
    const identifiers = new Set<string>();
    for (const [index, { path }] of documents.entries()) {
      const text = [path, ...content[index]!].join("\n");
      if (databaseContractTerms.test(text)) paths.push(path);
      else for (const match of text.toLowerCase().matchAll(/[a-z_]\w*/g)) identifiers.add(match[0]);
    }
    return { paths, identifiers, references: await readReferences(paths, 6_000) };
  }
  // Resolve imports within the same allowlisted tree and reuse blob reads.
  async function relativeImports(path: string) {
    if (!javascriptPath.test(path)) return [];
    const source = (await fileLines(path))?.join("\n") ?? "";
    const targets = new Set<string>();
    for (const match of source.matchAll(
      /^[ \t]*(?:import|export)\s+(?:[^;"']{1,1200}?\s+from\s*)?["'](\.{1,2}\/[^"'\n]+)["']/gm,
    )) {
      const name = posix.join(posix.dirname(path), match[1]);
      const base = name.replace(/\.jsx?$/, "");
      const resolved = [
        name,
        base + ".ts",
        base + ".tsx",
        base + ".js",
        base + "/index.ts",
        base + "/index.tsx",
        base + "/index.js",
      ].find((file) => files.has(file));
      if (resolved) targets.add(resolved);
    }
    return [...targets];
  }

  async function readReferences(paths: Iterable<string>, budget = 12_000) {
    const refs = await Promise.all(
      [...paths].map(async (path) => {
        const rows = await fileLines(path);
        if (!rows?.length || rows.length > 160) return;
        const text = rows.map((s, i) => i + 1 + ": " + s).join("\n");
        if (Buffer.byteLength(text) > toolBytes) return;
        return { path, from: 1, to: rows.length, text };
      }),
    );
    let bytes = 0;
    return refs
      .filter((ref) => ref !== undefined)
      .filter((ref) => {
        const size = Buffer.byteLength(JSON.stringify(ref));
        if (bytes + size > budget) return false;
        bytes += size;
        return true;
      });
  }
  async function imports(paths: Set<string>, limit = 6) {
    const targets = new Set<string>();
    for (const path of paths) {
      for (const target of await relativeImports(path)) {
        if (!paths.has(target)) targets.add(target);
        if (targets.size >= limit) return readReferences(targets);
      }
    }
    return readReferences(targets);
  }

  let migrationTables: Promise<{ path: string; tables: Set<string> }[]> | undefined;
  async function indexMigrations() {
    const paths = [...files.keys()]
      .filter((path) => /(?:^|\/)migrations\/[^/]+\.sql$/i.test(path))
      .sort((a, b) => b.localeCompare(a))
      .slice(0, 24);
    const index: { path: string; tables: Set<string> }[] = [];
    for (let offset = 0; offset < paths.length; offset += 4) {
      const entries = await Promise.all(
        paths.slice(offset, offset + 4).map(async (path) => {
          const up =
            (await fileLines(path))?.join("\n").split(/^\s*--\s*migrate:down\b/im, 1)[0] ?? "";
          const tables = new Set(
            [...up.matchAll(sqlTableReference)].map(([, name]) => name.toLowerCase()),
          );
          return { path, tables };
        }),
      );
      index.push(...entries);
    }
    return index;
  }

  async function setupReferences(patches: { filename: string; patch: string }[]) {
    const paths = new Set<string>();
    const tables = new Set<string>();
    for (const { filename, patch } of patches) {
      if (filename.startsWith("apps/backend/") || filename.startsWith(".github/workflows/")) {
        if (/\b(?:dbmate|migrate:up|DATABASE_(?:URL|PATH)|node:sqlite)\b/.test(patch)) {
          paths.add("apps/backend/package.json");
          // This tracked file contains the public SQLite path configuration.
          paths.add("apps/backend/.env");
        }
        for (const [, name] of patch.matchAll(sqlTableReference)) tables.add(name.toLowerCase());
      }
    }
    if (tables.size) {
      const migrations = await (migrationTables ??= indexMigrations());
      for (const entry of migrations) {
        if ([...entry.tables].some((table) => tables.has(table))) paths.add(entry.path);
        if (paths.size >= 4) break;
      }
    }
    return readReferences([...paths].slice(0, 4), 4_000);
  }

  async function verificationContext(causes: Set<string>, changedPaths: Iterable<string>) {
    const changed = new Set(changedPaths);
    const targets = new Set<string>();
    const modules = [...causes].filter((path) => javascriptPath.test(path));
    for (const path of modules) {
      for (const target of await relativeImports(path)) targets.add(target);
    }

    // Search the same source directory for unchanged callers, with a fixed blob budget.
    const scopes = new Set(
      modules.map((path) => {
        const src = /^(?:.*\/)?src\//.exec(path)?.[0];
        const directory = posix.dirname(path);
        return src ?? (directory === "." ? "" : directory + "/");
      }),
    );
    const possibleCallers = [...changed]
      .filter((path) => !causes.has(path) && javascriptPath.test(path))
      .slice(0, modules.length ? 12 : 0);
    const unchanged = [...smallModules].filter(
      (path) => !changed.has(path) && [...scopes].some((scope) => path.startsWith(scope)),
    );
    // Root entry points are useful when a changed handler is reached through a router.
    unchanged.sort((a, b) => a.split("/").length - b.split("/").length);
    possibleCallers.push(...unchanged.slice(0, 12));
    const importedBy = new Map<string, string[]>();
    for (let i = 0; i < possibleCallers.length; i += 4) {
      const paths = possibleCallers.slice(i, i + 4);
      const imports = await Promise.all(paths.map(relativeImports));
      for (const [index, path] of paths.entries()) {
        for (const target of imports[index]) {
          const callers = importedBy.get(target) ?? [];
          callers.push(path);
          importedBy.set(target, callers);
        }
      }
    }
    const callers = new Set<string>();
    let frontier = modules;
    for (let depth = 0; depth < 3 && frontier.length; depth++) {
      const next: string[] = [];
      for (const path of frontier) {
        const source = (await fileLines(path))?.join("\n") ?? "";
        const symbols = [
          ...source.matchAll(/\bexport\s+(?:async\s+)?(?:function|const|class)\s+([\w$]+)/g),
        ].map((match) => match[1]);
        for (const caller of importedBy.get(path) ?? []) {
          if (causes.has(caller) || callers.has(caller)) continue;
          if (!changed.has(caller) && symbols.length) {
            const content = (await fileLines(caller))?.join("\n") ?? "";
            const identifiers = new Set(content.match(/[\w$]+/g));
            if (!symbols.some((symbol) => identifiers.has(symbol))) continue;
          }
          callers.add(caller);
          next.push(caller);
        }
      }
      frontier = next;
    }

    const related = new Set([...causes, ...[...targets].slice(0, 2), ...callers, ...targets]);
    // In spare slots, follow one more import through a dependency changed in this PR.
    if (related.size < 8) {
      const intermediates = [...targets]
        .filter((path) => changed.has(path) && !causes.has(path))
        .slice(0, 2);
      const dependencies = await Promise.all(intermediates.map(relativeImports));
      for (const path of dependencies
        .flat()
        .filter((path) => !related.has(path))
        .slice(0, 2))
        related.add(path);
    }
    const paths = [...related].slice(0, 8);
    return { paths, references: await readReferences(paths) };
  }

  return {
    execute: run,
    fileLines,
    imports,
    setupReferences,
    verificationContext,
    databaseContractSources,
    headCommit: sha,
    canRead: (path: string) => files.has(path),
  };
}
