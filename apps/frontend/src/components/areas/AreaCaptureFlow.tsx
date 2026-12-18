import { ArrowLeftIcon, Box, Flex, Text } from "@yamada-ui/react";
import { type ComponentProps, useEffect, useState } from "react";
import { CameraCapture } from "../camera/CameraCapture.tsx";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";
import { AreaPicker } from "./AreaPicker.tsx";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCaptureFlowProps = Pick<ComponentProps<typeof AreaPicker>, "areas">;

type Screen =
  | { kind: "select" }
  | { kind: "camera" }
  | { kind: "captured"; imageUrl: string }
  | { kind: "existing"; imageUrl: string; areaName: string };

export function AreaCaptureFlow({ areas }: AreaCaptureFlowProps) {
  const [screen, setScreen] = useState<Screen>({ kind: "select" });
  const [pin, setPin] = useState<PinPosition | null>(null);
  const capturedUrl = screen.kind === "captured" ? screen.imageUrl : undefined;

  useEffect(() => {
    if (capturedUrl) return () => URL.revokeObjectURL(capturedUrl);
  }, [capturedUrl]);

  function returnToSelection() {
    setScreen({ kind: "select" });
    setPin(null);
  }

  if (screen.kind === "camera") {
    return (
      <CameraCapture
        title="エリアを撮影"
        onClose={returnToSelection}
        onCapture={(photo) => setScreen({ kind: "captured", imageUrl: URL.createObjectURL(photo) })}
      />
    );
  }

  if (screen.kind === "select") {
    return (
      <Box as="main" pt="clamp(2rem, 16dvh, 8.625rem)" pb="8">
        <AreaPicker
          areas={areas}
          onStartCapture={() => setScreen({ kind: "camera" })}
          onSelectArea={(areaId) => {
            const area = areas.find(({ id }) => id === areaId);
            if (area)
              setScreen({ kind: "existing", imageUrl: area.image.url, areaName: area.name });
          }}
        />
      </Box>
    );
  }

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
        imageUrl={screen.imageUrl}
        pin={pin}
        photoOverlay={
          screen.kind === "existing" ? (
            <AreaNameOverlay initialName={screen.areaName} readOnly />
          ) : (
            <AreaNameOverlay />
          )
        }
        onPinChange={setPin}
      />
    </Box>
  );
}
