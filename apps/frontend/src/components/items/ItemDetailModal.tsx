import { useState, useRef } from "react";
import { foundLocations, type Area, type FoundLocationService } from "../../foundLocations.ts";
import { AreaCaptureFlow } from "../areas/AreaCaptureFlow.tsx";
import type { RegistrationLocation } from "../../query/registerLostItem.ts";
import { Box, Flex, Image, MapPinIcon, Modal, Text } from "@yamada-ui/react";
import { createCallable } from "react-call";
import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import { AreaCard } from "../areas/AreaSelectCard.tsx";
import type { PinPosition } from "../areas/LocationPinPicker.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";

type NamedPhoto = { name: string; image: { url: string } };
type LocationDetail = PinPosition & { id: number; area: Area };

export type Item = NamedPhoto & {
  id: number;
  correctLocationDetail: LocationDetail;
  foundLocationDetails: LocationDetail[];
};

type DetailProps = { item: Item; onUpdate: (item: Item) => void };
export const ItemDetailModal = createCallable<
  DetailProps,
  void,
  { service?: FoundLocationService }
>(({ item: initialItem, onUpdate, call }) => {
  const service = call.root.service ?? foundLocations;
  const [item, setItem] = useState(initialItem);
  const [areas, setAreas] = useState<Area[]>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const created = useRef<{ photo: Blob; area: Area } | null>(null);
  const onClose = () => call.end();

  async function startSelection() {
    setLoading(true);
    setFailed(false);
    try {
      setAreas(await service.listAreas());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  async function saveLocation({ area: selection, pin }: RegistrationLocation) {
    let area: Area | undefined;
    if (selection.kind === "existing") {
      area = areas?.find((a) => a.id === selection.areaId);
    } else {
      const cached = created.current;
      area =
        cached?.photo === selection.photo && cached.area.name === selection.name
          ? cached.area
          : await service.createArea(selection.name, selection.photo);
      created.current = { photo: selection.photo, area };
    }
    if (!area) throw new Error("Missing area");
    const id = await service.save(item.id, area.id, pin);
    const updated = {
      ...item,
      foundLocationDetails: [...item.foundLocationDetails, { id, area, ...pin }],
    };
    onUpdate(updated);
    setItem(updated);
    created.current = null;
    setAreas(undefined);
  }
  const original = item.correctLocationDetail;
  const locationsByArea = new Map<number, LocationDetail[]>();
  for (const location of item.foundLocationDetails) {
    const pins = locationsByArea.get(location.area.id);
    if (pins) pins.push(location);
    else locationsByArea.set(location.area.id, [location]);
  }
  return (
    <Modal.Root
      open
      onClose={areas ? undefined : onClose}
      closeOnOverlay={false}
      closeOnEsc={!areas}
      withCloseButton={false}
      size="full"
    >
      <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
        <Modal.Title layerStyle="visuallyHidden">{item.name}</Modal.Title>
        <Modal.Body alignItems="stretch" m="0" p="0">
          {areas ? (
            <AreaCaptureFlow
              item={item}
              areas={areas}
              onBackFromSelection={() => {
                created.current = null;
                setAreas(undefined);
              }}
              onSubmit={saveLocation}
            />
          ) : (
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
              <Box
                display="grid"
                gridTemplateColumns="repeat(2, minmax(0, 1fr))"
                alignItems="start"
                alignContent="start"
                flex="1"
                minH="0"
                overflowY="auto"
                gap="3"
                my="5"
                px="pageGutter"
                py="3"
              >
                <Box
                  as="figure"
                  outline="2px solid"
                  outlineColor="app.primary"
                  borderBottomRadius="18px"
                >
                  <AreaCard
                    locationType="あるべき場所"
                    name={original.area.name}
                    imageUrl={original.area.image.url}
                    pins={[original]}
                  />
                </Box>
                {Array.from(locationsByArea, ([areaId, pins]) => {
                  const { area } = pins[0];
                  return (
                    <Box as="figure" key={areaId}>
                      <AreaCard
                        locationType="見つけた場所"
                        name={area.name}
                        imageUrl={area.image.url}
                        pins={pins}
                      />
                    </Box>
                  );
                })}
              </Box>
              <Box px="pageGutter">
                {failed && <Text role="alert">エリアを読み込めませんでした。</Text>}
                <PrimaryActionButton
                  disabled={loading}
                  onClick={startSelection}
                  startIcon={<MapPinIcon boxSize="5" aria-hidden="true" />}
                >
                  別の場所で見つけた
                </PrimaryActionButton>
              </Box>
            </Flex>
          )}
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
});
