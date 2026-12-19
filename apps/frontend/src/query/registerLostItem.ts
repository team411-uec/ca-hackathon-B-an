import { apiClient, assertApiSuccess } from "../client.ts";
import type { PinPosition } from "../components/areas/LocationPinPicker.tsx";
import { foundLocations } from "../foundLocations.ts";
import { uploadImageId } from "./images.ts";

export type RegistrationArea =
  | { kind: "existing"; areaId: number }
  | { kind: "new"; name: string; photo: Blob };

export type RegistrationLocation = { area: RegistrationArea; pin: PinPosition };

export type LostItemRegistrationDraft = {
  name: string;
  photo: Blob;
  imageUpload?: Promise<string | undefined>;
  foundLocation: RegistrationLocation;
  correctLocation: RegistrationLocation;
};

export type RegisteredItem = { id: number };

type AreaProgress = {
  area: RegistrationArea;
  imageId?: string;
  id?: number;
};

export type RegistrationAttempt = {
  draft: LostItemRegistrationDraft;
  found: AreaProgress;
  correct: AreaProgress;
  correctLocationId?: number;
  itemImageId?: string;
  unconfirmedLocationId?: number;
  itemId?: number;
};

function sameArea(a: RegistrationArea, b: RegistrationArea) {
  return a.kind === "existing"
    ? b.kind === "existing" && a.areaId === b.areaId
    : b.kind === "new" && a.photo === b.photo && a.name === b.name;
}

function samePin(a: PinPosition, b: PinPosition) {
  return a.x === b.x && a.y === b.y;
}

export function prepareRegistrationAttempt(
  draft: LostItemRegistrationDraft,
  previous: RegistrationAttempt | undefined,
): RegistrationAttempt {
  // Once the item may exist, finish that exact submission before allowing another.
  if (previous?.itemId !== undefined || previous?.unconfirmedLocationId !== undefined) {
    return previous;
  }

  const { foundLocation, correctLocation } = draft;
  const progress = (area: RegistrationArea): AreaProgress => {
    if (area.kind === "existing") return { area, id: area.areaId };
    const cached = [previous?.found, previous?.correct].find(
      (entry) => entry?.area.kind === "new" && entry.area.photo === area.photo,
    );
    return {
      area,
      imageId: cached?.imageId,
      id: cached && sameArea(area, cached.area) ? cached.id : undefined,
    };
  };

  const found = progress(foundLocation.area);
  const correct = sameArea(foundLocation.area, correctLocation.area)
    ? found
    : progress(correctLocation.area);
  const sameCorrectLocation =
    previous &&
    sameArea(correctLocation.area, previous.draft.correctLocation.area) &&
    samePin(correctLocation.pin, previous.draft.correctLocation.pin);

  return {
    draft,
    found,
    correct,
    correctLocationId: sameCorrectLocation ? previous.correctLocationId : undefined,
    itemImageId: draft.photo === previous?.draft.photo ? previous.itemImageId : undefined,
  };
}

async function resolveArea(progress: AreaProgress): Promise<number> {
  const { area } = progress;
  if (area.kind === "existing") return area.areaId;
  if (progress.id !== undefined) return progress.id;

  progress.imageId ??= await uploadImageId(area.photo);
  const response = await apiClient.areas.$post({
    json: { name: area.name, imageId: progress.imageId },
  });
  assertApiSuccess(response, "エリアを登録できませんでした。");
  progress.id = (await response.json()).id;
  return progress.id;
}

async function createCorrectLocation(areaId: number, pin: PinPosition): Promise<number> {
  const response = await apiClient["location-details"].$post({ json: { areaId, ...pin } });
  assertApiSuccess(response, "あるべき場所を保存できませんでした。");
  return (await response.json()).id;
}

async function createItem(attempt: RegistrationAttempt, correctLocationDetailId: number) {
  // Reuse the upload started for name suggestion, even if it is still in flight.
  attempt.itemImageId ??=
    (await attempt.draft.imageUpload) ?? (await uploadImageId(attempt.draft.photo));
  attempt.unconfirmedLocationId = correctLocationDetailId;
  const response = await apiClient["lost-items"].$post({
    json: {
      name: attempt.draft.name,
      imageId: attempt.itemImageId,
      correctLocationDetailId,
    },
  });
  if (!response.ok && response.status < 500) attempt.unconfirmedLocationId = undefined;
  assertApiSuccess(response, "なくしものを登録できませんでした。");
  const { id } = await response.json();
  attempt.unconfirmedLocationId = undefined;
  return id;
}

export async function registerLostItem(attempt: RegistrationAttempt): Promise<RegisteredItem> {
  const { foundLocation, correctLocation } = attempt.draft;
  const foundAreaId = await resolveArea(attempt.found);
  const correctAreaId = await resolveArea(attempt.correct);
  attempt.correctLocationId ??= await createCorrectLocation(correctAreaId, correctLocation.pin);

  // Either POST can succeed even if its response never reaches the browser.
  if (attempt.unconfirmedLocationId !== undefined || attempt.itemId !== undefined) {
    const response = await apiClient["lost-items"].$get();
    assertApiSuccess(response, "前回の登録結果を確認できませんでした。");
    const items = await response.json();
    const saved = items.find((item) =>
      attempt.itemId !== undefined
        ? item.id === attempt.itemId
        : item.correctLocationDetail.id === attempt.unconfirmedLocationId,
    );
    if (saved) {
      attempt.itemId = saved.id;
      const recorded = saved.foundLocationDetails.some(
        (location) => location.area.id === foundAreaId && samePin(location, foundLocation.pin),
      );
      if (recorded) return { id: saved.id };
    } else if (attempt.itemId !== undefined) {
      throw new Error("Registered item not found");
    }
    attempt.unconfirmedLocationId = undefined;
  }

  attempt.itemId ??= await createItem(attempt, attempt.correctLocationId);
  await foundLocations.save(attempt.itemId, foundAreaId, foundLocation.pin);
  return { id: attempt.itemId };
}
