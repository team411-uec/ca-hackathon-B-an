import { Box, Image, Text } from "@yamada-ui/react";
import { useState } from "react";

import { LocationPin } from "./LocationPin.tsx";
import type { PinPosition } from "./LocationPinPicker.tsx";

type AreaCardProps = {
  name: string;
  imageUrl: string;
  locationType?: "あるべき場所" | "見つけた場所";
  pins?: readonly (PinPosition & { id: number; foundCount: number })[];
};
export function AreaCard({ name, imageUrl, pins, locationType }: AreaCardProps) {
  const [loadedImage, setLoadedImage] = useState<string>();
  const highlighted = locationType === "あるべき場所";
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

type AreaSelectCardProps = AreaCardProps & {
  onSelect: () => void;
  disabled?: boolean;
};

export function AreaSelectCard({ onSelect, disabled, ...card }: AreaSelectCardProps) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-label={card.locationType ? `${card.locationType}　${card.name}` : card.name}
      outline={card.locationType === "あるべき場所" ? "2px solid" : undefined}
      outlineColor="app.primary"
      borderBottomRadius="18px"
      mt={card.pins?.some((pin) => pin.y < 0.2) ? "12" : undefined}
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
      <AreaCard {...card} />
    </Box>
  );
}
