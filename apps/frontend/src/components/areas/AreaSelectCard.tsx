import { Box, Image, Text } from "@yamada-ui/react";

type AreaSelectCardProps = {
  name: string;
  imageUrl: string;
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
      <Image src={imageUrl} alt="" display="block" w="full" aspectRatio="2 / 1" objectFit="cover" />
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
      >
        {name}
      </Text>
    </Box>
  );
}
