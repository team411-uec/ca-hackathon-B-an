import { apiClient } from "../client.ts";

export async function checkSession(signal: AbortSignal) {
  const response = await apiClient.me.$get({}, { init: { signal, cache: "no-store" } });
  const status: number = response.status;

  if (status === 200) return true;
  if (status === 401) return false;
  throw new Error(`Failed to check session: ${status}`);
}
