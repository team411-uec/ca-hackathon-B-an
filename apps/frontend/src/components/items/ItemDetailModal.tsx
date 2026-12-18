import { Box, Flex, Image, MapPinIcon, Modal } from "@yamada-ui/react";
import { createCallable } from "react-call";
import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import { AreaCard } from "../areas/AreaSelectCard.tsx";
import type { PinPosition } from "../areas/LocationPinPicker.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";

type NamedPhoto = { name: string; image: { url: string } };
type LocationDetail = PinPosition & { id: number; area: NamedPhoto };

export type Item = NamedPhoto & {
  id: number;
  correctLocationDetail: LocationDetail;
  foundLocationDetails: LocationDetail[];
};

export const ItemDetailModal = createCallable<{ item: Item }, void>(({ item, call }) => {
  const onClose = () => call.end();
  const locations = [item.correctLocationDetail, ...item.foundLocationDetails];
  return (
    <Modal.Root open onClose={onClose} withCloseButton={false} size="full">
      <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
        <Modal.Title layerStyle="visuallyHidden">{item.name}</Modal.Title>
        <Modal.Body alignItems="stretch" m="0" p="0">
          <Flex
            direction="column"
            h="100dvh"
            w="full"
            pt="5"
            pb="calc(2rem + env(safe-area-inset-bottom))"
          >
            <ScreenHeader
              title={item.name}
              onBack={onClose}
              trailing={
                <Image
                  src={item.image.url}
                  alt=""
                  boxSize="20"
                  rounded="xl"
                  objectFit="cover"
                  flexShrink="0"
                />
              }
            />
            <Flex
              direction="column"
              flex="1"
              minH="0"
              overflowY="auto"
              gap="6"
              my="5"
              px="pageGutter"
              py="3"
            >
              {locations.map(({ id, area, x, y }, index) => (
                <Box as="figure" key={id} flexShrink="0">
                  <AreaCard
                    name={`${index === 0 ? "登録場所" : "見つけた場所"}　${area.name}`}
                    imageUrl={area.image.url}
                    pin={{ x, y }}
                  />
                </Box>
              ))}
            </Flex>
            <Box px="pageGutter">
              <PrimaryActionButton
                disabled
                startIcon={<MapPinIcon boxSize="5" aria-hidden="true" />}
              >
                別の場所で見つけた
              </PrimaryActionButton>
            </Box>
          </Flex>
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
});
