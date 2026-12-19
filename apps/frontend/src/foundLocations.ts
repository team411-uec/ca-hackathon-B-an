import { apiClient, assertApiSuccess } from "./client.ts";
import type { PinPosition } from "./components/areas/LocationPinPicker.tsx";
import { uploadImageId } from "./query/images.ts";

export type Area = { id: number; name: string; image: { url: string } };
export type FoundLocationService = {
  listAreas: () => Promise<Area[]>;
  createArea: (name: string, photo: Blob) => Promise<Area>;
  save: (itemId: number, areaId: number, pin: PinPosition) => Promise<number>;
  recordExisting: (itemId: number, locationDetailId: number) => Promise<number>;
};

async function postFoundLocation(
  itemId: number,
  json: { locationDetailId: number } | (PinPosition & { areaId: number }),
) {
  const response = await apiClient["lost-items"][":id"]["found-locations"].$post({
    param: { id: String(itemId) },
    json,
  });
  assertApiSuccess(response, "見つけた場所を保存できませんでした。");
  return (await response.json()).locationDetailId;
}

export const foundLocations: FoundLocationService = {
  async listAreas() {
    const response = await apiClient.areas.$get();
    assertApiSuccess(response, "エリアを読み込めませんでした。");
    return response.json();
  },
  async createArea(name, photo) {
    const imageId = await uploadImageId(photo);
    const response = await apiClient.areas.$post({ json: { name, imageId } });
    assertApiSuccess(response, "エリアを登録できませんでした。");
    return response.json();
  },
  save(itemId, areaId, { x, y }) {
    return postFoundLocation(itemId, { areaId, x, y });
  },
  recordExisting(itemId, locationDetailId) {
    return postFoundLocation(itemId, { locationDetailId });
  },
};
