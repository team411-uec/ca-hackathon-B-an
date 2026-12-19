import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import { ArrowLeftIcon, Box, Flex, Image, Text } from "@yamada-ui/react";
import { type ComponentProps, useEffect, useState } from "react";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { ItemRegistrationForm } from "../items/ItemRegistrationForm.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";
import { AreaPicker } from "./AreaPicker.tsx";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCaptureFlowProps = Pick<ComponentProps<typeof AreaPicker>, "areas"> & {
  onBackFromSelection?: () => void;
  saving?: boolean;
  saveError?: string;
  onSignInAgain?: () => void;
} & (
    | { item?: undefined; onSubmit: (draft: LostItemRegistrationDraft) => void }
    | {
        item: { name: string; image: { url: string } };
        onSubmit: (location: LostItemRegistrationDraft["location"]) => Promise<void>;
      }
  );

type CapturedPhoto = { blob: Blob; imageUrl: string };

type RegistrationArea =
  | { kind: "existing"; areaId: number }
  | { kind: "new"; name: string; photo: Blob };

export type LostItemRegistrationDraft = {
  name: string;
  photo: Blob;
  location: { area: RegistrationArea; pin: PinPosition };
};

type Screen =
  | { kind: "select" }
  | { kind: "camera" }
  | { kind: "captured"; photo: CapturedPhoto }
  | { kind: "existing"; areaId: number; imageUrl: string; areaName: string };

type Step = "area" | "item-camera" | "item-registration" | "edit-location";

export function AreaCaptureFlow({
  areas,
  onBackFromSelection,
  onSubmit,
  item,
  saving: savingItem,
  saveError,
  onSignInAgain,
}: AreaCaptureFlowProps) {
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const badge = item && (
    <Flex
      align="center"
      gap="2"
      rounded="full"
      bg="app.card"
      p="1"
      pr="3"
      maxW="40%"
      minW="0"
      boxShadow="sm"
    >
      <Image
        src={item.image.url}
        alt=""
        boxSize="8"
        rounded="full"
        objectFit="cover"
        flexShrink="0"
      />
      <Text truncated fontSize="sm" fontWeight="bold" color="app.heading" title={item.name}>
        {item.name}
      </Text>
    </Flex>
  );
  const [step, setStep] = useState<Step>("area");
  const [screen, setScreen] = useState<Screen>({ kind: "select" });
  const [areaName, setAreaName] = useState<string>();
  const [pin, setPin] = useState<PinPosition | null>(null);
  const [editingPin, setEditingPin] = useState<PinPosition | null>(null);
  const [itemPhoto, setItemPhoto] = useState<CapturedPhoto | null>(null);
  const [itemName, setItemName] = useState("");
  const areaPhotoUrl = screen.kind === "captured" ? screen.photo.imageUrl : undefined;
  const itemPhotoUrl = itemPhoto?.imageUrl;

  useEffect(() => {
    if (areaPhotoUrl) return () => URL.revokeObjectURL(areaPhotoUrl);
  }, [areaPhotoUrl]);

  useEffect(() => {
    if (itemPhotoUrl) return () => URL.revokeObjectURL(itemPhotoUrl);
  }, [itemPhotoUrl]);

  function returnToSelection() {
    setFailed(false);
    setScreen({ kind: "select" });
    setAreaName(undefined);
    setPin(null);
  }

  if (step === "item-camera") {
    return (
      <CameraCapture
        title="ものを撮影"
        onClose={() => setStep(itemPhoto ? "item-registration" : "area")}
        onCapture={(blob) => {
          setItemPhoto({ blob, imageUrl: URL.createObjectURL(blob) });
          setStep("item-registration");
        }}
      />
    );
  }

  if (screen.kind === "camera") {
    return (
      <CameraCapture
        title="エリアを撮影"
        onClose={returnToSelection}
        onCapture={(blob) =>
          setScreen({ kind: "captured", photo: { blob, imageUrl: URL.createObjectURL(blob) } })
        }
      />
    );
  }

  if (screen.kind === "select") {
    return (
      <Box as="main" pt="5" pb="8">
        <ScreenHeader
          title="見つけた場所"
          onBack={onBackFromSelection}
          backLabel={item ? "アイテム詳細に戻る" : undefined}
          trailing={badge}
        />
        <Box mt="clamp(2rem, 9dvh, 4.875rem)">
          <AreaPicker
            areas={areas}
            onStartCapture={() => setScreen({ kind: "camera" })}
            onSelectArea={(areaId) => {
              const area = areas.find(({ id }) => id === areaId);
              if (area)
                setScreen({
                  kind: "existing",
                  areaId,
                  imageUrl: area.image.url,
                  areaName: area.name,
                });
            }}
          />
        </Box>
      </Box>
    );
  }

  const imageUrl = screen.kind === "captured" ? screen.photo.imageUrl : screen.imageUrl;
  const locationName = screen.kind === "existing" ? screen.areaName : areaName;
  const editingLocation = step === "edit-location";
  const displayedPin = editingLocation ? editingPin : pin;
  const updatePin = editingLocation ? setEditingPin : setPin;

  const area: RegistrationArea | undefined =
    screen.kind === "existing"
      ? { kind: "existing", areaId: screen.areaId }
      : locationName
        ? { kind: "new", name: locationName, photo: screen.photo.blob }
        : undefined;

  if (!item && step === "item-registration" && itemPhoto && pin && locationName && area) {
    return (
      <ItemRegistrationForm
        imageUrl={itemPhoto.imageUrl}
        name={itemName}
        location={{ name: locationName, imageUrl }}
        onNameChange={setItemName}
        onBack={() => setStep("area")}
        onRetake={() => setStep("item-camera")}
        onEditLocation={() => {
          setEditingPin(pin);
          setStep("edit-location");
        }}
        onSubmit={(name) => onSubmit({ name, photo: itemPhoto.blob, location: { area, pin } })}
        saving={savingItem}
        saveError={saveError}
        onSignInAgain={onSignInAgain}
      />
    );
  }

  async function confirmLocation() {
    if (!displayedPin || !area || saving) return;
    if (item) {
      setSaving(true);
      setFailed(false);
      try {
        await onSubmit({ area, pin: displayedPin });
      } catch {
        setFailed(true);
      } finally {
        setSaving(false);
      }
      return;
    }

    if (editingLocation) setPin(displayedPin);
    setStep(itemPhoto ? "item-registration" : "item-camera");
  }

  return (
    <Box as="main" inert={saving} px="pageGutter" pt="5" pb="8">
      <Flex as="header" align="center" gap="2" mb="9">
        <Box
          as="button"
          type="button"
          aria-label={editingLocation ? "登録画面に戻る" : "エリア選択に戻る"}
          display="grid"
          placeItems="center"
          boxSize="10"
          rounded="full"
          color="app.heading"
          cursor="pointer"
          onClick={editingLocation ? () => setStep("item-registration") : returnToSelection}
        >
          <ArrowLeftIcon boxSize="5" aria-hidden="true" />
        </Box>
        <Text as="h1" textStyle="pageTitle" mr="auto">
          位置を指定
        </Text>
        {badge}
      </Flex>
      <LocationPinPicker
        imageUrl={imageUrl}
        pin={displayedPin}
        photoOverlay={
          (screen.kind === "existing" || editingLocation) && locationName ? (
            <AreaNameOverlay initialName={locationName} readOnly />
          ) : (
            <AreaNameOverlay
              initialName={areaName}
              onConfirmName={setAreaName}
              onEditName={() => setAreaName(undefined)}
            />
          )
        }
        onPinChange={updatePin}
        onClearPin={() => updatePin(null)}
      />
      {failed && <Text role="alert">保存できませんでした。もう一度お試しください。</Text>}
      <PrimaryActionButton
        disabled={saving || !displayedPin || !locationName}
        mt="8"
        onClick={confirmLocation}
      >
        {saving ? "保存中…" : item ? "見つけた場所を登録" : editingLocation ? "場所を確定" : "次へ"}
      </PrimaryActionButton>
    </Box>
  );
}
