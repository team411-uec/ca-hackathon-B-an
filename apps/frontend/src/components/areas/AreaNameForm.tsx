import { Box, CheckIcon, IconButton } from "@yamada-ui/react";
import { type FormEvent, useState } from "react";
import { AreaNameInput } from "./AreaNameInput.tsx";

type AreaNameFormProps = {
  initialName?: string;
  onConfirm: (name: string) => void;
};

export function AreaNameForm({ initialName = "", onConfirm }: AreaNameFormProps) {
  const [name, setName] = useState(initialName);
  const trimmedName = name.trim();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (trimmedName) onConfirm(trimmedName);
  }

  return (
    <Box as="form" w="14rem" maxW="full" onSubmit={handleSubmit}>
      <AreaNameInput
        hideLabel
        autoFocus={initialName !== ""}
        placeholder="エリア名を入力"
        maxLength={100}
        h="11"
        rounded="full"
        bg="app.card"
        color="app.heading"
        paddingInlineEnd="12"
        value={name}
        onChange={(event) => setName(event.currentTarget.value)}
        endElement={
          <IconButton
            type="submit"
            aria-label="エリア名を確定"
            icon={<CheckIcon aria-hidden="true" />}
            variant="ghost"
            rounded="full"
            boxSize="11"
            color="app.primary"
            disabled={!trimmedName}
          />
        }
      />
    </Box>
  );
}
