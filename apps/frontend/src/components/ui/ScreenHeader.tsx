import { ArrowLeftIcon, Flex, IconButton, Text } from "@yamada-ui/react";
import type { ReactNode } from "react";

type ScreenHeaderProps = {
  title: string;
  backLabel?: string;
  onBack?: () => void;
  trailing?: ReactNode;
};

export function ScreenHeader({
  title,
  onBack,
  trailing,
  backLabel = "アイテム一覧に戻る",
}: ScreenHeaderProps) {
  return (
    <Flex as="header" align="start" gap="2" minH="10" px="pageGutter">
      {onBack && (
        <IconButton
          type="button"
          aria-label={backLabel}
          icon={<ArrowLeftIcon aria-hidden="true" />}
          variant="ghost"
          boxSize="10"
          rounded="full"
          color="app.heading"
          onClick={onBack}
        />
      )}
      <Text
        as="h1"
        textStyle="pageTitle"
        flex="1"
        minW="0"
        overflowWrap="anywhere"
        maxH="25dvh"
        overflowY="auto"
      >
        {title}
      </Text>
      {trailing}
    </Flex>
  );
}
