import { Badge, Box, MapPinIcon } from "@yamada-ui/react";
import type { PinPosition } from "./LocationPinPicker.tsx";

type LocationPinProps = {
  pin: PinPosition;
  foundCount?: number;
  label?: string;
  selected?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
};

export function LocationPin({
  pin,
  foundCount,
  label = "ピン",
  selected = false,
  disabled,
  onSelect,
}: LocationPinProps) {
  const position = { left: `${pin.x * 100}%`, top: `${pin.y * 100}%` };
  const color = selected ? "app.primary" : "app.pin";
  // Keep the tip on the saved coordinate even at the top edge.
  const below = (foundCount !== undefined || selected) && pin.y < 0.2;
  const icon = (
    <MapPinIcon
      aria-hidden="true"
      boxSize="9"
      color="white"
      fill={color}
      transform={below ? "rotate(180deg)" : undefined}
      pointerEvents="none"
    />
  );

  if (!onSelect && foundCount === undefined && !selected) {
    return (
      <Box
        as="span"
        position="absolute"
        {...position}
        transform="translate(-50%, -100%)"
        display="flex"
        pointerEvents="none"
      >
        {icon}
      </Box>
    );
  }

  return (
    <Box
      as={onSelect ? "button" : "span"}
      {...(onSelect
        ? {
            type: "button" as const,
            "aria-label": `${label}、発見${foundCount ?? 1}回`,
            "aria-pressed": selected,
            disabled,
            onClick: onSelect,
          }
        : { "aria-hidden": true, pointerEvents: "none" as const })}
      position="absolute"
      {...position}
      transform={below ? "translateX(-50%)" : "translate(-50%, -100%)"}
      zIndex={selected ? 1 : undefined}
      boxSize="11"
      display="flex"
      alignItems={below ? "flex-start" : "flex-end"}
      justifyContent="center"
      p="0"
      rounded="full"
      bg={selected ? "app.tonal" : "transparent"}
      outline={selected ? "2px solid" : undefined}
      outlineColor="app.primary"
      cursor={onSelect ? "pointer" : undefined}
      _focusVisible={{ outline: "3px solid", outlineColor: "app.primary", outlineOffset: "2px" }}
    >
      {icon}
      {foundCount !== undefined && foundCount > 1 && (
        <Badge
          aria-hidden="true"
          position="absolute"
          bottom={below ? undefined : "8"}
          top={below ? "8" : undefined}
          bg={color}
          color="white"
          border="2px solid"
          borderColor="white"
          rounded="full"
          minW="6"
          h="6"
          px="1"
          fontSize="xs"
          fontWeight="bold"
          justifyContent="center"
        >
          {foundCount}
        </Badge>
      )}
    </Box>
  );
}
