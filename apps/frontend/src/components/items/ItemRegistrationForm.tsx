import {
  ArrowLeftIcon,
  Box,
  Button,
  CameraIcon,
  CheckIcon,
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
  location: { name: string; imageUrl: string };
  onNameChange: (name: string) => void;
  onBack: () => void;
  onRetake: () => void;
  onEditLocation: () => void;
  onSubmit: (name: string) => void;
  saving?: boolean;
  saveError?: string;
  onSignInAgain?: () => void;
};

const maxNameLength = 100;

export function ItemRegistrationForm({
  imageUrl,
  name,
  location,
  onNameChange,
  onBack,
  onRetake,
  onEditLocation,
  onSubmit,
  saving = false,
  saveError,
  onSignInAgain,
}: ItemRegistrationFormProps) {
  const trimmedName = name.trim();
  const locked = saving || Boolean(onSignInAgain);
  const canSubmit = !locked && trimmedName.length > 0 && trimmedName.length <= maxNameLength;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canSubmit) onSubmit(trimmedName);
  }

  return (
    <Box
      as="form"
      display="flex"
      flexDirection="column"
      minH="100dvh"
      px="pageGutter"
      pt="5"
      pb="8"
      onSubmit={submit}
    >
      <Flex as="header" align="center" gap="2" mb="9">
        <IconButton
          type="button"
          aria-label="位置指定に戻る"
          icon={<ArrowLeftIcon aria-hidden="true" />}
          variant="ghost"
          boxSize="10"
          rounded="full"
          color="app.heading"
          disabled={saving}
          onClick={onBack}
        />
        <Text as="h1" textStyle="pageTitle">
          新規登録
        </Text>
      </Flex>
      <Box position="relative">
        <Image src={imageUrl} alt="撮影したものの写真" display="block" w="full" rounded="xl" />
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
          disabled={locked}
          onClick={onRetake}
        />
      </Box>

      <Field.Root mt="8" label="名前" required requiredIndicator={false}>
        <Input
          h="14"
          rounded="lg"
          bg="app.card"
          color="app.heading"
          focusBorderColor="app.primary"
          placeholder="ものの名前を入力"
          maxLength={maxNameLength}
          disabled={locked}
          value={name}
          onChange={(event) => onNameChange(event.currentTarget.value)}
        />
      </Field.Root>

      <Button
        type="button"
        aria-label={`見つけた場所を変更: ${location.name}`}
        variant="ghost"
        mt="8"
        h="auto"
        justifyContent="flex-start"
        gap="4"
        p="2"
        rounded="xl"
        bg="app.card"
        color="app.heading"
        disabled={locked}
        onClick={onEditLocation}
      >
        <Image
          src={location.imageUrl}
          alt=""
          boxSize="20"
          flexShrink="0"
          objectFit="cover"
          rounded="lg"
        />
        <Box as="span" flex="1" minW="0" textAlign="start" whiteSpace="normal">
          <Text as="span" display="block" fontSize="sm" color="app.body">
            見つけた場所
          </Text>
          <Text as="span" display="block" fontSize="lg" overflowWrap="anywhere">
            {location.name}
          </Text>
        </Box>
        <ChevronRightIcon boxSize="5" color="app.body" aria-hidden="true" />
      </Button>

      <Box mt="auto" pt="8">
        {saveError && (
          <Text role="alert" mb="3" color="red.700">
            {saveError}
          </Text>
        )}
        {onSignInAgain ? (
          <PrimaryActionButton onClick={onSignInAgain}>ログインに戻る</PrimaryActionButton>
        ) : (
          <PrimaryActionButton
            type="submit"
            startIcon={<CheckIcon boxSize="5" aria-hidden="true" />}
            loading={saving}
            disabled={!canSubmit}
          >
            登録
          </PrimaryActionButton>
        )}
      </Box>
    </Box>
  );
}
