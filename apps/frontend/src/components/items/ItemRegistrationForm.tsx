import {
  ArrowLeftIcon,
  Box,
  CameraIcon,
  Field,
  Flex,
  IconButton,
  Image,
  Input,
  Text,
} from "@yamada-ui/react";
import type { FormEvent } from "react";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";

type ItemRegistrationFormProps = {
  imageUrl: string;
  name: string;
  suggesting?: boolean;
  onNameChange: (name: string) => void;
  onBack: () => void;
  onRetake: () => void;
  onNext: (name: string) => void;
};

const maxNameLength = 100;

export function ItemRegistrationForm({
  imageUrl,
  name,
  suggesting = false,
  onNameChange,
  onBack,
  onRetake,
  onNext,
}: ItemRegistrationFormProps) {
  const trimmedName = name.trim();
  const canContinue = trimmedName.length > 0 && trimmedName.length <= maxNameLength;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canContinue) onNext(trimmedName);
  }

  return (
    <Box
      as="form"
      display="grid"
      gridTemplateColumns="minmax(0, 1fr)"
      gridTemplateRows="auto minmax(6rem, 1fr) auto auto"
      minH="100dvh"
      px="pageGutter"
      pt="4"
      pb="max(1rem, env(safe-area-inset-bottom))"
      onSubmit={submit}
    >
      <Flex as="header" align="center" gap="2" mb="4">
        <IconButton
          type="button"
          aria-label="アイテム一覧に戻る"
          icon={<ArrowLeftIcon aria-hidden="true" />}
          variant="ghost"
          boxSize="10"
          rounded="full"
          color="app.heading"
          onClick={onBack}
        />
        <Text as="h1" textStyle="pageTitle">
          新規登録
        </Text>
      </Flex>
      <Box position="relative">
        <Image
          src={imageUrl}
          alt="撮影したものの写真"
          position="absolute"
          inset="0"
          boxSize="full"
          objectFit="contain"
          rounded="xl"
        />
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

      <Field.Root mt="4" label="名前" required requiredIndicator={false}>
        <Input
          h="14"
          rounded="lg"
          bg="app.card"
          color="app.heading"
          focusBorderColor="app.primary"
          placeholder={suggesting ? "名前を推測中…" : "ものの名前を入力"}
          _placeholder={suggesting ? { color: "app.body", opacity: 0.9 } : undefined}
          aria-busy={suggesting}
          maxLength={maxNameLength}
          value={name}
          onChange={(event) => onNameChange(event.currentTarget.value)}
        />
      </Field.Root>

      <Box pt="5">
        <PrimaryActionButton type="submit" disabled={!canContinue}>
          見つけた場所を設定
        </PrimaryActionButton>
      </Box>
    </Box>
  );
}
