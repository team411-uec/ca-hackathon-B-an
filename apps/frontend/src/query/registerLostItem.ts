import { apiClient, assertApiSuccess, type RegistrationProgress } from "../client.ts";
import type { LostItemRegistrationDraft } from "../components/areas/AreaCaptureFlow.tsx";
import { uploadImageId } from "./images.ts";

export type RegisteredItem = { id: number };

export type RegistrationAttempt = RegistrationProgress & {
  draft: LostItemRegistrationDraft;
  unconfirmedLocationId?: number;
};

export function prepareRegistrationAttempt(
  draft: LostItemRegistrationDraft,
  previous: RegistrationAttempt | undefined,
): RegistrationAttempt {
  if (!previous) return { draft };

  const { area, pin } = draft.location;
  const { area: oldArea, pin: oldPin } = previous.draft.location;
  const sameAreaPhoto =
    area.kind === "new" && oldArea.kind === "new" && area.photo === oldArea.photo;
  const sameArea =
    area.kind === "existing"
      ? oldArea.kind === "existing" && area.areaId === oldArea.areaId
      : oldArea.kind === "new" && sameAreaPhoto && area.name === oldArea.name;
  const samePin = sameArea && pin.x === oldPin.x && pin.y === oldPin.y;

  return {
    draft,
    areaImageId: sameAreaPhoto ? previous.areaImageId : undefined,
    areaId: sameArea ? previous.areaId : undefined,
    locationDetailId: samePin ? previous.locationDetailId : undefined,
    itemImageId: draft.photo === previous.draft.photo ? previous.itemImageId : undefined,
    unconfirmedLocationId: previous.unconfirmedLocationId,
  };
}

async function resolveArea(attempt: RegistrationAttempt): Promise<number> {
  const { area } = attempt.draft.location;
  if (area.kind === "existing") return area.areaId;
  if (attempt.areaId !== undefined) return attempt.areaId;

  attempt.areaImageId ??= await uploadImageId(area.photo);
  const response = await apiClient.areas.$post({
    json: { name: area.name, imageId: attempt.areaImageId },
  });
  assertApiSuccess(response, "エリアを登録できませんでした。");
  return (await response.json()).id;
}

async function registerLocation(attempt: RegistrationAttempt, areaId: number): Promise<number> {
  const { x, y } = attempt.draft.location.pin;
  const response = await apiClient["location-details"].$post({ json: { areaId, x, y } });
  assertApiSuccess(response, "位置を保存できませんでした。");
  return (await response.json()).id;
}

export async function registerLostItem(attempt: RegistrationAttempt): Promise<RegisteredItem> {
  if (attempt.unconfirmedLocationId !== undefined) {
    // The previous request may have saved the item before its response was lost.
    const response = await apiClient["lost-items"].$get();
    assertApiSuccess(response, "前回の登録結果を確認できませんでした。");
    const items = await response.json();
    const saved = items.find(
      (item) => item.correctLocationDetail.id === attempt.unconfirmedLocationId,
    );
    attempt.unconfirmedLocationId = undefined;
    if (saved) return { id: saved.id };
  }

  attempt.areaId ??= await resolveArea(attempt);
  attempt.locationDetailId ??= await registerLocation(attempt, attempt.areaId);
  attempt.itemImageId ??= await uploadImageId(attempt.draft.photo);

  // Only a definite rejection or a decoded success can clear this marker.
  attempt.unconfirmedLocationId = attempt.locationDetailId;
  const response = await apiClient["lost-items"].$post({
    json: {
      name: attempt.draft.name,
      imageId: attempt.itemImageId,
      correctLocationDetailId: attempt.locationDetailId,
    },
  });
  if (!response.ok && response.status < 500) attempt.unconfirmedLocationId = undefined;
  assertApiSuccess(response, "なくしものを登録できませんでした。");
  const { id } = await response.json();
  attempt.unconfirmedLocationId = undefined;
  return { id };
}
