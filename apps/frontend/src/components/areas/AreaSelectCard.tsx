import { Box, Image, Text } from "@yamada-ui/react";

import { LocationPin, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCardProps = {
  name: string;
  imageUrl: string;
  highlighted?: boolean;
  pins?: readonly (PinPosition & { id: number })[];
};
export function AreaCard({ name, imageUrl, pins, highlighted }: AreaCardProps) {
  return (
    <>
      <Box as="span" display="block" position="relative">
        <Image
          src={imageUrl}
          alt=""
          display="block"
          w="full"
          aspectRatio={pins ? undefined : "2 / 1"}
          h={pins ? "auto" : undefined}
          objectFit="cover"
        />
        {pins?.map((pin) => (
          <LocationPin key={pin.id} pin={pin} />
        ))}
      </Box>
      <Text
        as="span"
        display="block"
        px="4"
        py="3"
        bg={highlighted ? "app.tonal" : "app.card"}
        color={highlighted ? "app.primary" : "app.heading"}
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

type AreaSelectCardProps = Pick<AreaCardProps, "name" | "imageUrl"> & {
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
