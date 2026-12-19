import { createContext, useContext, useEffect, useRef, useState } from "react";
import { uploadImageId } from "../../query/images.ts";
import type { LostItemRegistrationDraft } from "../../query/registerLostItem.ts";
import { suggestItemName } from "../../query/suggestItemName.ts";

export const ItemPhotoContext = createContext({ uploadImageId, suggestItemName });

type ItemPhoto = Pick<LostItemRegistrationDraft, "photo" | "imageUpload">;
const suggestionTimeoutMs = 20_000;

export function useItemPhoto() {
  const api = useContext(ItemPhotoContext);
  const [itemPhoto, setItemPhoto] = useState<ItemPhoto>();
  const [name, setName] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const edited = useRef(false);
  const cancelPhoto = useRef<(() => void) | null>(null);

  useEffect(() => () => cancelPhoto.current?.(), []);

  function editName(value: string) {
    edited.current = true;
    setSuggesting(false);
    setName(value);
  }

  async function suggest(imageUpload: Promise<string | undefined>, controller: AbortController) {
    const { signal } = controller;
    // Registration may still need the upload after the suggestion deadline.
    const timeout = setTimeout(() => {
      if (signal.aborted) return;
      controller.abort();
      setSuggesting(false);
    }, suggestionTimeoutMs);
    try {
      const imageId = await imageUpload;
      if (!imageId || signal.aborted || edited.current) return;
      const candidate = await api.suggestItemName(imageId, signal);
      if (!signal.aborted && !edited.current) setName(candidate);
    } catch {
      // Suggestions are optional. Keep manual entry available.
    } finally {
      clearTimeout(timeout);
      if (!signal.aborted) setSuggesting(false);
    }
  }

  function capture(photo: Blob) {
    cancelPhoto.current?.();
    if (edited.current && name.trim()) {
      setItemPhoto({ photo });
      return;
    }

    edited.current = false;
    setName("");
    setSuggesting(true);
    const upload = new AbortController();
    const suggestion = new AbortController();
    cancelPhoto.current = () => {
      upload.abort();
      suggestion.abort();
    };
    const imageUpload = api.uploadImageId(photo, upload.signal).catch(() => undefined);
    setItemPhoto({ photo, imageUpload });
    void suggest(imageUpload, suggestion);
  }

  return { itemPhoto, name, suggesting, capture, editName, confirmName: setName };
}
