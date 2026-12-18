import { Flex, IconButton, PencilIcon, Text } from "@yamada-ui/react";
import { useState } from "react";
import { AreaNameForm } from "./AreaNameForm.tsx";

type AreaNameOverlayProps =
  | {
      readOnly?: false;
      initialName?: string;
      onConfirmName?: (name: string) => void;
      onEditName?: () => void;
    }
  | {
      readOnly: true;
      initialName: string;
      onConfirmName?: never;
      onEditName?: never;
    };

export function AreaNameOverlay({
  initialName,
  readOnly,
  onConfirmName,
  onEditName,
}: AreaNameOverlayProps) {
  const [areaName, setAreaName] = useState(initialName);
  const [editing, setEditing] = useState(initialName === undefined);

  if (!readOnly && editing) {
    return (
      <AreaNameForm
        initialName={areaName}
        onConfirm={(name) => {
          setAreaName(name);
          setEditing(false);
          onConfirmName?.(name);
        }}
      />
    );
  }

  return (
    <Flex
      align="center"
      justify="space-between"
      w={readOnly ? undefined : "14rem"}
      maxW="full"
      rounded="full"
      bg="app.card"
      color="app.heading"
    >
      <Text px="4" py="2" minW="0" fontWeight="bold" overflowWrap="anywhere">
        {readOnly ? initialName : areaName}
      </Text>
      {!readOnly && (
        <IconButton
          type="button"
          aria-label="エリア名を編集"
          icon={<PencilIcon aria-hidden="true" />}
          variant="ghost"
          rounded="full"
          boxSize="11"
          flexShrink="0"
          color="app.primary"
          onClick={() => {
            setEditing(true);
            onEditName?.();
          }}
        />
      )}
    </Flex>
  );
}
