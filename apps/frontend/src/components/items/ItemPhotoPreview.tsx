import { ArrowLeftIcon, Box, CameraIcon, Flex, IconButton, Image, Text } from "@yamada-ui/react";

type ItemPhotoPreviewProps = {
  imageUrl: string;
  onBack: () => void;
  onRetake: () => void;
};

export function ItemPhotoPreview({ imageUrl, onBack, onRetake }: ItemPhotoPreviewProps) {
  return (
    <Box as="main" px="pageGutter" pt="5" pb="8">
      <Flex as="header" align="center" gap="2" mb="9">
        <IconButton
          type="button"
          aria-label="位置指定に戻る"
          icon={<ArrowLeftIcon aria-hidden="true" />}
          variant="ghost"
          boxSize="10"
          rounded="full"
          color="app.heading"
          onClick={onBack}
        />
        <Text as="h1" textStyle="pageTitle">
          ものの写真
        </Text>
      </Flex>
      <Box position="relative">
        <Image src={imageUrl} alt="撮影したものの写真" display="block" w="full" rounded="xl" />
        <IconButton
          type="button"
          aria-label="撮り直す"
          icon={<CameraIcon aria-hidden="true" />}
          position="absolute"
          right="4"
          bottom="4"
          boxSize="12"
          rounded="full"
          bg="app.card"
          color="app.primary"
          onClick={onRetake}
        />
      </Box>
    </Box>
  );
}
