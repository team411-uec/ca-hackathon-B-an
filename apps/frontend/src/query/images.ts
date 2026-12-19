import { apiClient, assertApiSuccess } from "../client.ts";

export async function uploadImageId(photo: Blob, signal?: AbortSignal): Promise<string> {
  const response = await apiClient.images.$post({}, { init: { body: photo, signal } });
  assertApiSuccess(response, "写真をアップロードできませんでした。");
  return (await response.json()).id;
}
