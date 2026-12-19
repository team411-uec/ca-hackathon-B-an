import { useEffect, useState } from "react";
import type { RegistrationArea } from "../../query/registerLostItem.ts";
import type { Area } from "../../foundLocations.ts";

export function usePhotoPreview() {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url);
  }, [url]);

  function preview(photo?: Blob) {
    setUrl(photo ? URL.createObjectURL(photo) : undefined);
  }
  return [url, preview] as const;
}

export function areaPreview(areas: readonly Area[], area?: RegistrationArea, url?: string) {
  if (!area) return;
  if (area.kind === "new") return url ? { name: area.name, imageUrl: url } : undefined;
  const saved = areas.find(({ id }) => id === area.areaId);
  if (saved) return { name: saved.name, imageUrl: saved.image.url };
}
