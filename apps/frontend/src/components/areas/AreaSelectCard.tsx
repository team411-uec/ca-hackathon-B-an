import { Box, Image, Text } from "@yamada-ui/react";

import { LocationPin, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCardProps = { name: string; imageUrl: string; pin?: PinPosition };
export function AreaCard({ name, imageUrl, pin }: AreaCardProps) {
  return (
    <>
      <Box as="span" display="block" position="relative">
        <Image
          src={imageUrl}
          alt=""
          display="block"
          w="full"
          aspectRatio={pin ? undefined : "2 / 1"}
          h={pin ? "auto" : undefined}
          objectFit="cover"
        />
        {pin && <LocationPin pin={pin} />}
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

type AreaSelectCardProps = Omit<AreaCardProps, "pin"> & {
  onSelect: () => void;
};

export function AreaSelectCard({ name, imageUrl, onSelect }: AreaSelectCardProps) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onSelect}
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
      <AreaCard name={name} imageUrl={imageUrl} />
    </Box>
  );
}
