import { apiClient, assertApiSuccess } from "../client.ts";

export async function uploadImageId(photo: Blob): Promise<string> {
  const response = await apiClient.images.$post({}, { init: { body: photo } });
  assertApiSuccess(response, "写真をアップロードできませんでした。");
  return (await response.json()).id;
}
