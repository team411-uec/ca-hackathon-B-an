import { Box, CameraIcon, Text, VStack } from "@yamada-ui/react";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { AreaSelectCard } from "./AreaSelectCard.tsx";

type AreaPickerArea = {
  id: number;
  name: string;
  image: { url: string };
};

type AreaPickerProps = {
  areas: readonly AreaPickerArea[];
  capturedArea?: { name: string; imageUrl: string; onSelect: () => void };
  onSelectArea: (areaId: number) => void;
  onStartCapture: () => void;
};

export function AreaPicker({ areas, capturedArea, onSelectArea, onStartCapture }: AreaPickerProps) {
  return (
    <VStack w="full" align="stretch" gap="8" px="pageGutter">
      <PrimaryActionButton
        startIcon={<CameraIcon boxSize="5" aria-hidden="true" />}
        onClick={onStartCapture}
      >
        新しいエリアを撮影
      </PrimaryActionButton>

      {capturedArea && (
        <Box as="section">
          <Text as="h2" mb="5" color="app.body" fontWeight="bold">
            今回撮影したエリア
          </Text>
          <AreaSelectCard {...capturedArea} />
        </Box>
      )}
      {areas.length > 0 && (
        <Box as="section">
          <Text as="h2" mb="5" color="app.body" fontWeight="bold">
            登録済みのエリア
          </Text>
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
        </Box>
      )}
    </VStack>
  );
}
