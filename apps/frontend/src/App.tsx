import type { FoundLocationService } from "./foundLocations.ts";
import { ItemDetailModal } from "./components/items/ItemDetailModal.tsx";
import { ItemList, type ItemListProps } from "./components/items/ItemList.tsx";
import { Flex, PlusIcon, Text, HStack } from "@yamada-ui/react";
import { useState } from "react";
import type { LostItemRegistrationDraft } from "./components/areas/AreaCaptureFlow.tsx";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { LoginModal } from "./components/login/LoginModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";
import { getAreas } from "./query/areas.ts";

type AppProps = ItemListProps & {
  locationService?: FoundLocationService;
  onRegistrationDraft?: (draft: LostItemRegistrationDraft) => void;
};

export function App({ onRegistrationDraft, loadItems, locationService }: AppProps) {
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

  // TODO: ログイン状態の確認APIができたら初期値を取得する。
  const [loggedIn, setLoggedIn] = useState(false);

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
        <HStack alignItems="center" justifyContent="space-between" mb="6">
          <Text as="h1" textStyle="pageTitle">
            なくしもの
          </Text>
          {!loggedIn && (
            <PrimaryActionButton w="auto" onClick={() => void LoginModal.call()}>
              ログイン
            </PrimaryActionButton>
          )}
        </HStack>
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
      <LostItemRegistrationModal />
      <LoginModal onAuthenticated={() => setLoggedIn(true)} />
    </>
  );
}
