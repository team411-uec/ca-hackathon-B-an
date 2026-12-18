import type { FoundLocationService } from "./foundLocations.ts";
import { ItemDetailModal } from "./components/items/ItemDetailModal.tsx";
import { ItemList, type ItemListProps } from "./components/items/ItemList.tsx";
import { Flex, PlusIcon, Text } from "@yamada-ui/react";
import type { LostItemRegistrationDraft } from "./components/areas/AreaCaptureFlow.tsx";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";

type AppProps = ItemListProps & {
  locationService?: FoundLocationService;
  onRegistrationDraft?: (draft: LostItemRegistrationDraft) => void;
};

export function App({ onRegistrationDraft, loadItems, locationService }: AppProps) {
  async function startRegistration() {
    const draft = await LostItemRegistrationModal.call();
    if (draft) onRegistrationDraft?.(draft);
  }

  return (
    <>
      <Flex
        as="main"
        direction="column"
        h="100dvh"
        px="pageGutter"
        pt="7"
        pb="calc(2rem + env(safe-area-inset-bottom))"
      >
        <Text as="h1" textStyle="pageTitle">
          なくしもの
        </Text>
        <ItemList loadItems={loadItems} />
        <PrimaryActionButton
          mt="auto"
          startIcon={<PlusIcon boxSize="5" aria-hidden="true" />}
          onClick={() => void startRegistration()}
        >
          新規登録
        </PrimaryActionButton>
      </Flex>

      <ItemDetailModal service={locationService} />
      <LostItemRegistrationModal areas={[]} />
    </>
  );
}
