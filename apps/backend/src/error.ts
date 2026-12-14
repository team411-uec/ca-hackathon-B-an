import { HTTPException } from "hono/http-exception";

/** Hono RPC に成功時のレスポンス型を伝え、実行時は 501 を返す。 */
export function notImplemented<T>(_response: T): T {
  throw new HTTPException(501, { message: "not implemented" });
}
