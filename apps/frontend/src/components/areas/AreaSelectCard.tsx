import { Box, Image, Text } from "@yamada-ui/react";
import { useState } from "react";

import { LocationPin } from "./LocationPin.tsx";
import type { PinPosition } from "./LocationPinPicker.tsx";

type AreaCardProps = {
  name: string;
  imageUrl: string;
  pins?: readonly (PinPosition & { id: number; foundCount: number })[];
};
export function AreaCard({ name, imageUrl, pins }: AreaCardProps) {
  const [loadedImage, setLoadedImage] = useState<string>();

  return (
    <>
      <Box as="span" display="block" position="relative">
        <Image
          src={imageUrl}
          alt=""
          display="block"
          w="full"
          aspectRatio={pins ? "auto 3 / 2" : "2 / 1"}
          h={pins ? "auto" : undefined}
          objectFit="cover"
          onLoad={pins ? () => setLoadedImage(imageUrl) : undefined}
        />
        {loadedImage === imageUrl &&
          pins?.map((pin) => <LocationPin key={pin.id} pin={pin} foundCount={pin.foundCount} />)}
      </Box>
      <Text
        as="span"
        display="block"
        px="4"
        py="3"
        bg="app.card"
        color="app.heading"
        borderWidth="1px"
        borderTopWidth="0"
        borderColor="app.border"
        borderBottomLeftRadius="18px"
        borderBottomRightRadius="18px"
        fontWeight="bold"
        overflowWrap="anywhere"
      >
        {name}
      </Text>
    </>
  );
}

type AreaSelectCardProps = AreaCardProps & {
  onSelect: () => void;
  disabled?: boolean;
};

export function AreaSelectCard({ name, imageUrl, pins, onSelect, disabled }: AreaSelectCardProps) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-label={name}
      flexShrink="0"
      display="block"
      w="full"
      p="0"
      bg="transparent"
      textAlign="left"
      cursor="pointer"
      _focusVisible={{
        outline: "2px solid",
        outlineColor: "app.primary",
        outlineOffset: "2px",
      }}
    >
      <AreaCard name={name} imageUrl={imageUrl} pins={pins} />
    </Box>
  );
}
