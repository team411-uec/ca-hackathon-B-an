import { apiClient, assertApiSuccess } from "../client.ts";

export async function getAreas() {
  const response = await apiClient.areas.$get();
  assertApiSuccess(response, "エリアを読み込めませんでした。");
  return response.json();
}
