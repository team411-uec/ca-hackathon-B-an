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
import { areaPreview, usePhotoPreview } from "./usePhotoPreview.ts";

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

type Step = "found" | "item-camera" | "item-registration" | "edit-found" | "correct";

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
  const [step, setStep] = useState<Step>("found");
  const [found, setFound] = useState<RegistrationLocation>();
  const { itemPhoto, name: itemName, suggesting, capture, editName, confirmName } = useItemPhoto();
  const [itemUrl, previewItem] = usePhotoPreview();
  const [foundUrl, previewFound] = usePhotoPreview();
  const foundPreview = areaPreview(areas, found?.area, foundUrl);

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
        onClose={() => setStep(itemPhoto ? "item-registration" : "found")}
        onCapture={(photo) => {
          previewItem(photo);
          capture(photo);
          setStep("item-registration");
        }}
      />
    );
  }

  if (step === "item-registration" || step === "correct") {
    if (!itemPhoto || !itemUrl || !found || !foundPreview) return null;

    if (step === "correct") {
      return (
        <LocationStep
          key="correct"
          areas={areas}
          title="あるべき場所"
          action="登録"
          actionIcon={<CheckIcon boxSize="5" aria-hidden="true" />}
          item={{ name: itemName, image: { url: itemUrl } }}
          reuse={foundUrl ? { area: found.area, imageUrl: foundUrl } : undefined}
          onBack={() => setStep("item-registration")}
          backLabel="登録画面に戻る"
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

    return (
      <ItemRegistrationForm
        imageUrl={itemUrl}
        name={itemName}
        suggesting={suggesting}
        location={foundPreview}
        onNameChange={editName}
        onBack={() => setStep("found")}
        onRetake={() => setStep("item-camera")}
        onEditLocation={() => setStep("edit-found")}
        onNext={(name) => {
          confirmName(name);
          setStep("correct");
        }}
      />
    );
  }

  const editing = step === "edit-found";
  return (
    <LocationStep
      key={step}
      areas={areas}
      title="見つけた場所"
      action={itemPhoto ? "場所を確定" : "次へ"}
      initial={found}
      initialUrl={foundUrl}
      editing={editing}
      onBack={editing ? () => setStep("item-registration") : onBackFromSelection}
      backLabel={editing ? "登録画面に戻る" : undefined}
      onConfirm={(location) => {
        previewFound(location.area.kind === "new" ? location.area.photo : undefined);
        setFound(location);
        setStep(itemPhoto ? "item-registration" : "item-camera");
      }}
    />
  );
}
