import { Box, Button, Image, MapPinIcon, Text, Undo2Icon } from "@yamada-ui/react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

export type PinPosition = { x: number; y: number };

type LocationPinPickerProps = {
  imageUrl: string;
  pin: PinPosition | null;
  readOnly?: boolean;
  photoOverlay?: ReactNode;
  onPinChange: (position: PinPosition) => void;
  onClearPin?: () => void;
};

const center = { x: 0.5, y: 0.5 };
const arrowSteps: Partial<Record<string, PinPosition>> = {
  ArrowLeft: { x: -0.05, y: 0 },
  ArrowRight: { x: 0.05, y: 0 },
  ArrowUp: { x: 0, y: -0.05 },
  ArrowDown: { x: 0, y: 0.05 },
};

function clampToImage(value: number) {
  return Math.min(1, Math.max(0, value));
}

export function LocationPin({ pin }: { pin: PinPosition }) {
  return (
    <MapPinIcon
      aria-hidden="true"
      position="absolute"
      left={`${pin.x * 100}%`}
      top={`${pin.y * 100}%`}
      transform="translate(-50%, -100%)"
      boxSize="9"
      color="white"
      fill="app.pin"
      pointerEvents="none"
    />
  );
}

export function LocationPinPicker({
  imageUrl,
  pin,
  photoOverlay,
  readOnly = false,
  onPinChange,
  onClearPin,
}: LocationPinPickerProps) {
  function placePin(event: MouseEvent<HTMLButtonElement>) {
    if (event.detail === 0) {
      onPinChange(pin ?? center);
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    onPinChange({
      x: clampToImage((event.clientX - rect.left) / rect.width),
      y: clampToImage((event.clientY - rect.top) / rect.height),
    });
  }

  function movePin(event: KeyboardEvent<HTMLButtonElement>) {
    const step = arrowSteps[event.key];
    if (!step) return;

    event.preventDefault();
    const position = pin ?? center;
    onPinChange({ x: clampToImage(position.x + step.x), y: clampToImage(position.y + step.y) });
  }

  return (
    <Box>
      <Box position="relative" inert={readOnly}>
        <Box
          as="button"
          type="button"
          aria-label="エリアの写真にピンを置く。矢印キーで位置を調整できます"
          onClick={placePin}
          onKeyDown={movePin}
          display="block"
          position="relative"
          w="full"
          p="0"
          rounded="xl"
          cursor="crosshair"
          _focusVisible={{
            outline: "2px solid",
            outlineColor: "app.primary",
            outlineOffset: "2px",
          }}
        >
          <Image
            src={imageUrl}
            alt=""
            display="block"
            w="full"
            h="auto"
            rounded="xl"
            draggable={false}
          />
          {pin && <LocationPin pin={pin} />}
        </Box>
        {photoOverlay && (
          <Box position="absolute" top="3" left="3" maxW="calc(100% - 1.5rem)" zIndex="1">
            {photoOverlay}
          </Box>
        )}
      </Box>
      {readOnly ? null : pin && onClearPin ? (
        <Button
          type="button"
          display="flex"
          mx="auto"
          mt="6"
          variant="ghost"
          color="app.primary"
          onClick={onClearPin}
        >
          <Undo2Icon boxSize="5" aria-hidden="true" />
          置き直す
        </Button>
      ) : (
        <Text
          role="status"
          w="fit-content"
          mx="auto"
          mt="6"
          px="5"
          py="2"
          rounded="full"
          bg="app.tonal"
          color="app.primary"
          fontWeight="medium"
        >
          {pin ? "別の位置を選ぶとピンを置き直せます" : "写真をタップしてピンを置く"}
        </Text>
      )}
    </Box>
  );
}
