import { apiClient, uploadImage } from "./client.ts";
import type { PinPosition } from "./components/areas/LocationPinPicker.tsx";

export type Area = { id: number; name: string; image: { url: string } };
export type FoundLocationService = {
  listAreas: () => Promise<Area[]>;
  createArea: (name: string, photo: Blob) => Promise<Area>;
  save: (itemId: number, areaId: number, pin: PinPosition) => Promise<number>;
};

export const foundLocations: FoundLocationService = {
  async listAreas() {
    const response = await apiClient.areas.$get();
    if (!response.ok) throw new Error("Failed to load areas");
    return response.json();
  },
  async createArea(name, photo) {
    const upload = await uploadImage(photo);
    if (!upload.ok) throw new Error("Failed to upload image");
    const { id: imageId } = await upload.json();
    const response = await apiClient.areas.$post({ json: { name, imageId } });
    if (!response.ok) throw new Error("Failed to create area");
    return response.json();
  },
  async save(itemId, areaId, pin) {
    const response = await apiClient["lost-items"][":id"]["found-locations"].$post({
      param: { id: String(itemId) },
      json: { areaId, ...pin },
    });
    if (!response.ok) throw new Error("Failed to save location");
    return (await response.json()).locationDetailId;
  },
};
