type State =
  | "待機中"
  | "レビュー中"
  | "コード調査中"
  | "検証・統合中"
  | "完了"
  | "失敗"
  | "対象なし";

export function reviewProgress(models: string[], edit: (body: string) => Promise<void>) {
  const started = Date.now();
  const rows = new Map<string, { state: State; calls: number }>(
    models.map((model) => [model, { state: "待機中", calls: 0 }]),
  );
  let lastUpdate = started;
  let timer: NodeJS.Timeout | undefined;
  let pending = Promise.resolve();

  function elapsed() {
    const seconds = Math.floor((Date.now() - started) / 1000);
    return `経過時間 ${Math.floor(seconds / 60)}分${seconds % 60}秒`;
  }

  function render() {
    return [
      "### 🤖 AIレビュー実行中",
      "",
      "| モデル | 状態 | ツール使用回数 |",
      "| --- | --- | ---: |",
      ...Array.from(
        rows,
        ([model, row]) => `| ${model.replace("preview/", "")} | ${row.state} | ${row.calls} |`,
      ),
      "",
      elapsed(),
    ].join("\n");
  }

  function flush() {
    clearTimeout(timer);
    timer = undefined;
    lastUpdate = Date.now();
    const body = render();
    // Keep writes in order even if a previous GitHub request is still in flight.
    pending = pending
      .then(() => edit(body))
      .catch(() => {
        console.warn("進捗コメントを更新できませんでした。レビューを続行します。");
      });
  }

  function update(model: string, state: State) {
    const row = rows.get(model)!;
    row.state = state;
    if (state === "コード調査中") row.calls++;
    if (state === "失敗") flush();
    else timer ??= setTimeout(flush, Math.max(0, lastUpdate + 60_000 - Date.now()));
  }

  async function finish(summary: string) {
    clearTimeout(timer);
    await pending;
    await edit(`${summary}\n\n${elapsed()}`);
  }

  return { update, finish };
}
