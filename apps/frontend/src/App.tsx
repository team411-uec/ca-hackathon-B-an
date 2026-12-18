import { Flex, PlusIcon, Text } from "@yamada-ui/react";
import type { LostItemRegistrationDraft } from "./components/areas/AreaCaptureFlow.tsx";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";
import { getAreas } from "./query/areas.ts";

type AppProps = {
  onRegistrationDraft?: (draft: LostItemRegistrationDraft) => void;
};

export function App({ onRegistrationDraft }: AppProps) {
  async function startRegistration() {
    let areas;
    try {
      areas = await getAreas();
    } catch (error) {
      console.error("Error occurred while fetching areas:", error);
      return;
    }
    const draft = await LostItemRegistrationModal.call({ areas });
    if (draft) onRegistrationDraft?.(draft);
  }

  return (
    <>
      <Flex
        as="main"
        direction="column"
        minH="100dvh"
        px="pageGutter"
        pt="7"
        pb="calc(2rem + env(safe-area-inset-bottom))"
      >
        <Text as="h1" textStyle="pageTitle">
          なくしもの
        </Text>
        <PrimaryActionButton
          mt="auto"
          startIcon={<PlusIcon boxSize="5" aria-hidden="true" />}
          onClick={() => void startRegistration()}
        >
          新規登録
        </PrimaryActionButton>
      </Flex>

      <LostItemRegistrationModal />
    </>
  );
}
