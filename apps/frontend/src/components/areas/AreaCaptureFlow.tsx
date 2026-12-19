import { CheckIcon } from "@yamada-ui/react";
import { type ComponentProps, useState } from "react";
import type {
  LostItemRegistrationDraft,
  RegistrationLocation,
} from "../../query/registerLostItem.ts";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { ItemRegistrationForm } from "../items/ItemRegistrationForm.tsx";
import { useItemPhoto } from "../items/useItemPhoto.ts";
import type { AreaPicker } from "./AreaPicker.tsx";
import { LocationStep } from "./LocationStep.tsx";
import { usePhotoPreview } from "./usePhotoPreview.ts";

type AreaCaptureFlowProps = Pick<ComponentProps<typeof AreaPicker>, "areas"> & {
  onBackFromSelection?: () => void;
  onSelectExistingArea?: (areaId: number) => void;
  saveError?: string;
  retryOnly?: boolean;
  onSignInAgain?: () => void;
} & (
    | { item?: undefined; onSubmit: (draft: LostItemRegistrationDraft) => void | Promise<void> }
    | {
        item: { name: string; image: { url: string } };
        onSubmit: (location: RegistrationLocation) => Promise<void>;
      }
  );

type Step = "item-camera" | "item-registration" | "found" | "correct";

export function AreaCaptureFlow({
  areas,
  onBackFromSelection,
  onSelectExistingArea,
  onSubmit,
  item,
  saveError,
  retryOnly,
  onSignInAgain,
}: AreaCaptureFlowProps) {
  const [step, setStep] = useState<Step>("item-camera");
  const [found, setFound] = useState<RegistrationLocation>();
  const { itemPhoto, name: itemName, suggesting, capture, editName, confirmName } = useItemPhoto();
  const [itemUrl, previewItem] = usePhotoPreview();
  const [foundUrl, previewFound] = usePhotoPreview();

  if (item) {
    return (
      <LocationStep
        areas={areas}
        title="見つけた場所"
        action="見つけた場所を登録"
        item={{ name: item.name, image: { url: `${item.image.url}?size=thumbnail` } }}
        onSelectExistingArea={onSelectExistingArea}
        onBack={onBackFromSelection}
        backLabel="アイテム詳細に戻る"
        onConfirm={onSubmit}
      />
    );
  }

  if (step === "item-camera") {
    return (
      <CameraCapture
        title="ものを撮影"
        onClose={() => (itemPhoto ? setStep("item-registration") : onBackFromSelection?.())}
        onCapture={(photo) => {
          previewItem(photo);
          capture(photo);
          setStep("item-registration");
        }}
      />
    );
  }

  if (!itemPhoto || !itemUrl) return null;

  if (step === "item-registration") {
    return (
      <ItemRegistrationForm
        imageUrl={itemUrl}
        name={itemName}
        suggesting={suggesting}
        onNameChange={editName}
        onBack={() => onBackFromSelection?.()}
        onRetake={() => setStep("item-camera")}
        onNext={(name) => {
          confirmName(name);
          setStep("found");
        }}
      />
    );
  }

  const preview = { name: itemName, image: { url: itemUrl } };
  if (step === "found") {
    return (
      <LocationStep
        key="found"
        areas={areas}
        title="見つけた場所"
        action="あるべき場所を設定"
        item={preview}
        initial={found}
        initialUrl={foundUrl}
        editing={Boolean(found)}
        onBack={() => setStep("item-registration")}
        backLabel="登録画面に戻る"
        onConfirm={(location) => {
          if (location.area !== found?.area) {
            previewFound(location.area.kind === "new" ? location.area.photo : undefined);
          }
          setFound(location);
          setStep("correct");
        }}
      />
    );
  }

  if (!found) return null;
  return (
    <LocationStep
      key="correct"
      areas={areas}
      title="あるべき場所"
      action="登録"
      actionIcon={<CheckIcon boxSize="5" aria-hidden="true" />}
      item={preview}
      reuse={foundUrl ? { area: found.area, imageUrl: foundUrl } : undefined}
      onBack={() => setStep("found")}
      backLabel="見つけた場所に戻る"
      onConfirm={(correctLocation) =>
        onSubmit({
          name: itemName,
          ...itemPhoto,
          foundLocation: found,
          correctLocation,
        })
      }
      saveError={saveError}
      retryOnly={retryOnly}
      onClose={onBackFromSelection}
      onSignInAgain={onSignInAgain}
    />
  );
}
