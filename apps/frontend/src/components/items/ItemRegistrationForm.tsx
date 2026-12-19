import {
  ArrowLeftIcon,
  Box,
  CameraIcon,
  ChevronRightIcon,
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
  location: { name: string; imageUrl: string };
  onNameChange: (name: string) => void;
  onBack: () => void;
  onRetake: () => void;
  onEditLocation: () => void;
  onNext: (name: string) => void;
};

const maxNameLength = 100;

export function ItemRegistrationForm({
  imageUrl,
  name,
  suggesting = false,
  location,
  onNameChange,
  onBack,
  onRetake,
  onEditLocation,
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
      gridTemplateRows="auto minmax(6rem, 1fr) repeat(4, auto)"
      minH="100dvh"
      px="pageGutter"
      pt="4"
      pb="max(1rem, env(safe-area-inset-bottom))"
      onSubmit={submit}
    >
      <Flex as="header" align="center" gap="2" mb="4">
        <IconButton
          type="button"
          aria-label="位置指定に戻る"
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

      <Text mt="4" mb="2" fontWeight="medium" color="app.heading">
        見つけた場所
      </Text>
      <Flex
        as="button"
        type="button"
        aria-label={`見つけた場所を変更: ${location.name}`}
        align="center"
        gap="3"
        w="full"
        p="2"
        pr="4"
        rounded="xl"
        bg="app.card"
        boxShadow="sm"
        cursor="pointer"
        _focusVisible={{ outline: "2px solid", outlineColor: "app.primary", outlineOffset: "2px" }}
        onClick={onEditLocation}
      >
        <Image
          src={location.imageUrl}
          alt=""
          boxSize="10"
          rounded="full"
          objectFit="cover"
          flexShrink="0"
        />
        <Text
          as="span"
          flex="1"
          minW="0"
          textAlign="start"
          truncated
          fontWeight="bold"
          color="app.heading"
          title={location.name}
        >
          {location.name}
        </Text>
        <ChevronRightIcon flexShrink="0" boxSize="5" color="app.body" aria-hidden="true" />
      </Flex>

      <Box pt="5">
        <PrimaryActionButton
          type="submit"
          endIcon={<ChevronRightIcon boxSize="5" aria-hidden="true" />}
          disabled={!canContinue}
        >
          あるべき場所を設定
        </PrimaryActionButton>
      </Box>
    </Box>
  );
}
