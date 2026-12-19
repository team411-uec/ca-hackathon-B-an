import { apiClient, assertApiSuccess } from "../client.ts";

export async function suggestItemName(imageId: string, signal: AbortSignal): Promise<string> {
  const response = await apiClient["lost-items"]["suggest-name"][":imageId"].$get(
    { param: { imageId } },
    { init: { signal } },
  );
  assertApiSuccess(response, "名前を推測できませんでした。");
  return (await response.json()).name.trim();
}
