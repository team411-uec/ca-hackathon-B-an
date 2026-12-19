import { useRef, useState } from "react";
import { ApiError } from "../../client.ts";
import type { Area, FoundLocationService } from "../../foundLocations.ts";
import type { PinPosition } from "../areas/LocationPinPicker.tsx";
import type { Item } from "./ItemDetail.tsx";

type SavedPin = Item["correctLocationDetail"];
type Choice = { kind: "existing"; pin: SavedPin } | { kind: "new"; pin: PinPosition };

export type FoundPinOptions = {
  item: Item;
  area: Area;
  service: FoundLocationService;
  onSaved: (item: Item, kind: Choice["kind"]) => void;
  reloadItem: () => Promise<Item | undefined>;
};

function pinsInArea(item: Item, area: Area) {
  return [item.correctLocationDetail, ...item.foundLocationDetails].filter(
    (pin) => pin.area.id === area.id,
  );
}

export function useFoundPin({ item, area, service, onSaved, reloadItem }: FoundPinOptions) {
  const [choice, setChoice] = useState<Choice>();
  const [saving, setSaving] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [error, setError] = useState<string>();
  const inFlight = useRef(false);
  const pins = pinsInArea(item, area);

  function select(next?: Choice) {
    if (inFlight.current || unconfirmed) return;
    setError(undefined);
    setChoice(next);
  }

  async function save(selection: Choice): Promise<Item> {
    if (selection.kind === "new") {
      const id = await service.save(item.id, area.id, selection.pin);
      const added = { id, area, ...selection.pin, foundCount: 1 };
      return { ...item, foundLocationDetails: [...item.foundLocationDetails, added] };
    }

    const id = await service.recordExisting(item.id, selection.pin.id);
    const increment = (pin: SavedPin) =>
      pin.id === id ? { ...pin, foundCount: pin.foundCount + 1 } : pin;
    return {
      ...item,
      correctLocationDetail: increment(item.correctLocationDetail),
      foundLocationDetails: item.foundLocationDetails.map(increment),
    };
  }

  async function confirm() {
    if (!choice || inFlight.current) return;
    inFlight.current = true;
    setSaving(true);
    setError(undefined);
    try {
      if (!unconfirmed) {
        try {
          const updated = await save(choice);
          onSaved(updated, choice.kind);
          return;
        } catch (error) {
          if (error instanceof ApiError && error.status < 500) {
            setError(error.message);
            return;
          }
        }
      }

      // A lost response may hide a successful POST. Check the server before retrying.
      const latest = await reloadItem();
      if (!latest) throw new Error("Item not found");
      const recorded = pinsInArea(latest, area).some((pin) =>
        choice.kind === "existing"
          ? pin.id === choice.pin.id && pin.foundCount > choice.pin.foundCount
          : !pins.some((old) => old.id === pin.id) &&
            pin.x === choice.pin.x &&
            pin.y === choice.pin.y,
      );
      if (recorded) {
        onSaved(latest, choice.kind);
      } else {
        setUnconfirmed(false);
        setError("登録を確認できませんでした。もう一度お試しください。");
      }
    } catch {
      setUnconfirmed(true);
      setError("通信が途切れました。保存結果を確認してください。");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return { pins, choice, select, confirm, saving, error, unconfirmed };
}
