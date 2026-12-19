import { useState, useRef } from "react";
import type { Area, FoundLocationService } from "../../foundLocations.ts";
import { AreaCaptureFlow } from "../areas/AreaCaptureFlow.tsx";
import type { RegistrationLocation } from "../../query/registerLostItem.ts";
import { Box, Flex, Image, MapPinIcon, Modal, Text } from "@yamada-ui/react";
import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import { AreaSelectCard } from "../areas/AreaSelectCard.tsx";
import type { PinPosition } from "../areas/LocationPinPicker.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { FoundPinStep } from "./FoundPinStep.tsx";

type NamedPhoto = { name: string; image: { url: string } };
type LocationDetail = PinPosition & { id: number; area: Area; foundCount: number };

export type Item = NamedPhoto & {
  id: number;
  correctLocationDetail: LocationDetail;
  foundLocationDetails: LocationDetail[];
};

export type DetailProps = {
  item: Item;
  onUpdate: (item: Item) => void;
  reloadItem: () => Promise<Item | undefined>;
};

export function ItemDetail({
  item: initialItem,
  onUpdate,
  reloadItem,
  service,
  onClose,
}: DetailProps & { service: FoundLocationService; onClose: () => void }) {
  const [item, setItem] = useState(initialItem);
  const [areas, setAreas] = useState<Area[]>();
  const [activeArea, setActiveArea] = useState<Area>();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const created = useRef<{ photo: Blob; area: Area } | null>(null);

  function finishRegistration(updated: Item) {
    onUpdate(updated);
    setItem(updated);
    created.current = null;
    setActiveArea(undefined);
    setAreas(undefined);
  }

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
    finishRegistration({
      ...item,
      foundLocationDetails: [...item.foundLocationDetails, { id, area, ...pin, foundCount: 1 }],
    });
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
      onClose={areas || activeArea ? undefined : onClose}
      closeOnOverlay={false}
      closeOnEsc={!areas && !activeArea}
      withCloseButton={false}
      size="full"
    >
      <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
        <Modal.Title layerStyle="visuallyHidden">{item.name}</Modal.Title>
        <Modal.Body alignItems="stretch" m="0" p="0">
          {activeArea ? (
            <FoundPinStep
              area={activeArea}
              item={item}
              service={service}
              reloadItem={reloadItem}
              onSaved={(updated, kind) => {
                finishRegistration(updated);
                if (kind === "existing") onClose();
              }}
              backLabel={areas ? "エリア選択に戻る" : "アイテム詳細に戻る"}
              onBack={() => setActiveArea(undefined)}
            />
          ) : areas ? (
            <AreaCaptureFlow
              item={item}
              areas={areas}
              onBackFromSelection={() => {
                created.current = null;
                setAreas(undefined);
              }}
              onSelectExistingArea={(id) => setActiveArea(areas.find((area) => area.id === id))}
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
                <AreaSelectCard
                  locationType="あるべき場所"
                  name={original.area.name}
                  imageUrl={original.area.image.url}
                  pins={[original]}
                  onSelect={() => setActiveArea(original.area)}
                  disabled={loading}
                />
                {Array.from(locationsByArea, ([areaId, pins]) => {
                  const { area } = pins[0];
                  return (
                    <AreaSelectCard
                      key={areaId}
                      locationType="見つけた場所"
                      name={area.name}
                      imageUrl={area.image.url}
                      pins={pins}
                      onSelect={() => setActiveArea(area)}
                      disabled={loading}
                    />
                  );
                })}
              </Box>
              <Box px="pageGutter">
                {failed ? (
                  <Text role="alert">エリアを読み込めませんでした。</Text>
                ) : (
                  <Text fontSize="sm" textAlign="center" mb="2">
                    エリアをタップして見つけた位置を選択
                  </Text>
                )}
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
}
