import { Box, Flex, Text, XIcon } from "@yamada-ui/react";
import type { ReactNode, Ref } from "react";

type CameraCaptureViewProps = {
  title: string;
  preview: ReactNode;
  frameRef?: Ref<HTMLDivElement>;
  message?: string;
  captureDisabled?: boolean;
  onCapture: () => void;
  onClose: () => void;
};

export function CameraCaptureView({
  title,
  preview,
  frameRef,
  message,
  captureDisabled,
  onCapture,
  onClose,
}: CameraCaptureViewProps) {
  return (
    <Flex direction="column" h="100dvh" minH="20rem" bg="#121824" color="white">
      <Flex as="header" position="relative" align="center" justify="center" h="24" flexShrink="0">
        <Box
          as="button"
          type="button"
          aria-label="撮影画面を閉じる"
          position="absolute"
          left="3"
          boxSize="11"
          display="grid"
          placeItems="center"
          rounded="full"
          cursor="pointer"
          onClick={onClose}
        >
          <XIcon boxSize="5" aria-hidden="true" />
        </Box>
        <Text as="h1" fontSize="lg" fontWeight="bold">
          {title}
        </Text>
      </Flex>

      <Box position="relative" flex="1" minH="0" overflow="hidden">
        {preview}
        <Box
          ref={frameRef}
          aria-hidden="true"
          position="absolute"
          inset="0"
          m="auto"
          w="84%"
          h="66%"
          rounded="3xl"
          border="2px solid"
          borderColor="white/65"
          pointerEvents="none"
        />
        {message && (
          <Box position="absolute" inset="0" display="grid" placeItems="center" px="pageGutter">
            <Text role="status" rounded="lg" bg="black/80" p="3" textAlign="center">
              {message}
            </Text>
          </Box>
        )}
      </Box>

      <Flex align="center" justify="center" h="clamp(6rem, 21.3dvh, 11.625rem)" flexShrink="0">
        <Box
          as="button"
          type="button"
          aria-label="シャッター"
          disabled={captureDisabled}
          onClick={onCapture}
          display="grid"
          placeItems="center"
          boxSize="20"
          p="1"
          border="3px solid white"
          rounded="full"
          cursor="pointer"
          _disabled={{ opacity: 0.45, cursor: "not-allowed" }}
        >
          <Box as="span" boxSize="full" bg="white" rounded="full" aria-hidden="true" />
        </Box>
      </Flex>
    </Flex>
  );
}
