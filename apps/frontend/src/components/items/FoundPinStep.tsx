import { Box, CheckIcon, Flex, Text } from "@yamada-ui/react";
import type { Area, FoundLocationService } from "../../foundLocations.ts";
import { LocationPinPicker } from "../areas/LocationPinPicker.tsx";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";
import { ScreenHeader } from "../ui/ScreenHeader.tsx";
import type { Item } from "./ItemDetail.tsx";
import { useFoundPin } from "./useFoundPin.ts";

type FoundPinStepProps = {
  area: Area;
  item: Item;
  service: FoundLocationService;
  reloadItem: () => Promise<Item | undefined>;
  onSaved: (updated: Item) => void;
  onBack: () => void;
  backLabel: string;
};

export function FoundPinStep(props: FoundPinStepProps) {
  const { area, item, onBack, backLabel } = props;
  const { pins, choice, select, confirm, saving, error, unconfirmed } = useFoundPin(props);
  const selected = choice?.kind === "existing" ? choice.pin : undefined;

  return (
    <Flex
      as="main"
      direction="column"
      minH="100dvh"
      pt="5"
      pb="calc(2rem + env(safe-area-inset-bottom))"
    >
      <Box inert={saving}>
        <ScreenHeader title="見つけた場所" onBack={onBack} backLabel={backLabel} />
      </Box>
      <Box px="pageGutter" mt="5" mb="6">
        <Text color="app.body" fontSize="sm" truncated>
          {item.name}
        </Text>
        <Text
          as="h2"
          color="app.heading"
          fontWeight="bold"
          fontSize="lg"
          mb="3"
          overflowWrap="anywhere"
        >
          {area.name}
        </Text>
        <LocationPinPicker
          imageUrl={area.image.url}
          pin={choice?.kind === "new" ? choice.pin : null}
          onPinChange={(pin) => select({ kind: "new", pin })}
          onClearPin={() => select()}
          readOnly={saving || unconfirmed}
          existing={{
            areaName: area.name,
            pins,
            selectedId: selected?.id,
            onSelect: (id) => {
              const pin = pins.find((location) => location.id === id);
              if (pin) select(selected?.id === id ? undefined : { kind: "existing", pin });
            },
          }}
        />
      </Box>
      <Box px="pageGutter" mt="auto">
        {error && (
          <Text role="alert" mb="2" color="red.700">
            {error}
          </Text>
        )}
        <PrimaryActionButton
          startIcon={<CheckIcon boxSize="5" aria-hidden="true" />}
          disabled={!choice || saving}
          loading={saving}
          onClick={confirm}
        >
          {unconfirmed ? "保存結果を確認" : selected ? "ここで見つけた" : "見つけた場所を登録"}
        </PrimaryActionButton>
      </Box>
    </Flex>
  );
}
