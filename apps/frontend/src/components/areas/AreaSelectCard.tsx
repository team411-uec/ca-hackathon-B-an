import { Box, Image, Text } from "@yamada-ui/react";

import { LocationPin, type PinPosition } from "./LocationPinPicker.tsx";

type AreaCardProps = {
  name: string;
  imageUrl: string;
  locationType?: "あるべき場所" | "見つけた場所";
  pins?: readonly (PinPosition & { id: number })[];
};
export function AreaCard({ name, imageUrl, pins, locationType }: AreaCardProps) {
  const highlighted = locationType === "あるべき場所";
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
        px={locationType ? "2" : "4"}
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
        {locationType && (
          <Box
            as="span"
            display="block"
            w="fit-content"
            borderRadius="full"
            px="2"
            py="1"
            mb="1"
            fontSize="sm"
            bg={highlighted ? "app.primary" : "app.border"}
            color={highlighted ? "app.card" : "app.heading"}
          >
            {locationType}
          </Box>
        )}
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
