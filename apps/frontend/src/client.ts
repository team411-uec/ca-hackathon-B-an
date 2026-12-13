import { hc } from "hono/client";
import type { AppType } from "../../backend/src/app";

export const apiClient = hc<AppType>("/api");

export function uploadImage(image: Blob) {
  return apiClient.images.$post({}, { init: { body: image } });
}
