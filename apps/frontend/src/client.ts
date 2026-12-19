import { hc, type InferResponseType } from "hono/client";
import type { AppType } from "../../backend/src/app";

export const apiClient = hc<AppType>("/api");

export type Areas = InferResponseType<typeof apiClient.areas.$get, 200>;
export type Area = Areas[number];

export function uploadImage(image: Blob) {
  return apiClient.images.$post({}, { init: { body: image } });
}
