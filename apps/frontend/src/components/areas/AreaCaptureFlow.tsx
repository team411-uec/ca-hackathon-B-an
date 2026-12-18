import { ArrowLeftIcon, Box, Flex, IconButton, Text } from "@yamada-ui/react";
import { type ComponentProps, useEffect, useState } from "react";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { ItemRegistrationForm } from "../items/ItemRegistrationForm.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";
import { AreaPicker } from "./AreaPicker.tsx";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCaptureFlowProps = Pick<ComponentProps<typeof AreaPicker>, "areas"> & {
  onBackFromSelection?: () => void;
  onSubmit: (draft: LostItemRegistrationDraft) => void;
};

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

export function AreaCaptureFlow({ areas, onBackFromSelection, onSubmit }: AreaCaptureFlowProps) {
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
        <Flex as="header" align="center" gap="2" minH="10" px="pageGutter">
          {onBackFromSelection && (
            <IconButton
              type="button"
              aria-label="アイテム一覧に戻る"
              icon={<ArrowLeftIcon aria-hidden="true" />}
              variant="ghost"
              boxSize="10"
              rounded="full"
              color="app.heading"
              onClick={onBackFromSelection}
            />
          )}
          <Text as="h1" textStyle="pageTitle">
            見つけた場所
          </Text>
        </Flex>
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

  if (step === "item-registration" && itemPhoto && pin && locationName) {
    const area: RegistrationArea =
      screen.kind === "existing"
        ? { kind: "existing", areaId: screen.areaId }
        : { kind: "new", name: locationName, photo: screen.photo.blob };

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
      />
    );
  }

  function confirmLocation() {
    if (!displayedPin || !locationName) return;

    if (editingLocation) setPin(displayedPin);
    setStep(itemPhoto ? "item-registration" : "item-camera");
  }

  return (
    <Box as="main" px="pageGutter" pt="5" pb="8">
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
        <Text as="h1" textStyle="pageTitle">
          位置を指定
        </Text>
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
      <PrimaryActionButton
        disabled={!displayedPin || !locationName}
        mt="8"
        onClick={confirmLocation}
      >
        {editingLocation ? "場所を確定" : "次へ"}
      </PrimaryActionButton>
    </Box>
  );
}
