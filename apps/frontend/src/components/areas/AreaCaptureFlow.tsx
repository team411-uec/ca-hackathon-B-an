import { ArrowLeftIcon, Box, Flex, IconButton, Text } from "@yamada-ui/react";
import { type ComponentProps, useEffect, useState } from "react";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { ItemPhotoPreview } from "../items/ItemPhotoPreview.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";
import { AreaPicker } from "./AreaPicker.tsx";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCaptureFlowProps = Pick<ComponentProps<typeof AreaPicker>, "areas"> & {
  onBackFromSelection?: () => void;
};

type CapturedPhoto = { blob: Blob; imageUrl: string };

type Screen =
  | { kind: "select" }
  | { kind: "camera" }
  | { kind: "captured"; photo: CapturedPhoto }
  | { kind: "existing"; areaId: number; imageUrl: string; areaName: string };

type Step = "area" | "item-camera" | "item-preview";

export function AreaCaptureFlow({ areas, onBackFromSelection }: AreaCaptureFlowProps) {
  const [step, setStep] = useState<Step>("area");
  const [screen, setScreen] = useState<Screen>({ kind: "select" });
  const [areaName, setAreaName] = useState<string>();
  const [pin, setPin] = useState<PinPosition | null>(null);
  const [itemPhoto, setItemPhoto] = useState<CapturedPhoto | null>(null);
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
        onClose={() => setStep(itemPhoto ? "item-preview" : "area")}
        onCapture={(blob) => {
          setItemPhoto({ blob, imageUrl: URL.createObjectURL(blob) });
          setStep("item-preview");
        }}
      />
    );
  }

  if (step === "item-preview" && itemPhoto) {
    return (
      <ItemPhotoPreview
        imageUrl={itemPhoto.imageUrl}
        onBack={() => setStep("area")}
        onRetake={() => setStep("item-camera")}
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

  const canContinue = pin !== null && (screen.kind === "existing" || areaName !== undefined);

  return (
    <Box as="main" px="pageGutter" pt="5" pb="8">
      <Flex as="header" align="center" gap="2" mb="9">
        <Box
          as="button"
          type="button"
          aria-label="エリア選択に戻る"
          display="grid"
          placeItems="center"
          boxSize="10"
          rounded="full"
          color="app.heading"
          cursor="pointer"
          onClick={returnToSelection}
        >
          <ArrowLeftIcon boxSize="5" aria-hidden="true" />
        </Box>
        <Text as="h1" textStyle="pageTitle">
          位置を指定
        </Text>
      </Flex>
      <LocationPinPicker
        imageUrl={screen.kind === "captured" ? screen.photo.imageUrl : screen.imageUrl}
        pin={pin}
        photoOverlay={
          screen.kind === "existing" ? (
            <AreaNameOverlay initialName={screen.areaName} readOnly />
          ) : (
            <AreaNameOverlay
              initialName={areaName}
              onConfirmName={setAreaName}
              onEditName={() => setAreaName(undefined)}
            />
          )
        }
        onPinChange={setPin}
        onClearPin={() => setPin(null)}
      />
      <PrimaryActionButton
        disabled={!canContinue}
        mt="8"
        onClick={() => setStep(itemPhoto ? "item-preview" : "item-camera")}
      >
        次へ
      </PrimaryActionButton>
    </Box>
  );
}
