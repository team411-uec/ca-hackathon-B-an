import { Box, Button, CameraIcon, Text, VStack } from "@yamada-ui/react";
import { AreaSelectCard } from "./AreaSelectCard.tsx";

type AreaPickerArea = {
  id: number;
  name: string;
  image: { url: string };
};

type AreaPickerProps = {
  areas: readonly AreaPickerArea[];
  onSelectArea: (areaId: number) => void;
  onStartCapture: () => void;
};

export function AreaPicker({ areas, onSelectArea, onStartCapture }: AreaPickerProps) {
  return (
    <VStack w="full" align="stretch" gap="16" px="pageGutter">
      <Button
        type="button"
        h="14"
        rounded="full"
        bg="app.primary"
        color="white"
        onClick={onStartCapture}
        _hover={{ bg: "app.primary/90" }}
        _active={{ bg: "app.primary/80" }}
      >
        <CameraIcon boxSize="5" aria-hidden="true" />
        新しいエリアを撮影
      </Button>

      <Box as="section">
        <Text as="h2" mb="5" color="app.body" fontWeight="bold">
          登録済みのエリア
        </Text>
        {areas.length > 0 ? (
          <VStack as="ul" align="stretch" gap="5" listStyle="none" m="0" p="0">
            {areas.map((area) => (
              <Box as="li" key={area.id}>
                <AreaSelectCard
                  name={area.name}
                  imageUrl={area.image.url}
                  onSelect={() => onSelectArea(area.id)}
                />
              </Box>
            ))}
          </VStack>
        ) : (
          <Text color="app.body">登録済みのエリアはありません。</Text>
        )}
      </Box>
    </VStack>
  );
}
