import type { FoundLocationService } from "./foundLocations.ts";
import { ItemDetailModal } from "./components/items/ItemDetailModal.tsx";
import { ItemList, type ItemListProps } from "./components/items/ItemList.tsx";
import { Flex, PlusIcon, Text, HStack } from "@yamada-ui/react";
import { useEffect, useState } from "react";
import type { LostItemRegistrationDraft } from "./components/areas/AreaCaptureFlow.tsx";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { LoginModal } from "./components/login/LoginModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";
import { getAreas } from "./query/areas.ts";
import { checkSession } from "./query/auth.ts";

type AppProps = ItemListProps & {
  locationService?: FoundLocationService;
  onRegistrationDraft?: (draft: LostItemRegistrationDraft) => void;
  loadSession?: typeof checkSession;
};

export function App({
  onRegistrationDraft,
  loadItems,
  locationService,
  loadSession = checkSession,
}: AppProps) {
  const [sessionStatus, setSessionStatus] = useState<
    "checking" | "authenticated" | "unauthenticated" | "error"
  >("checking");
  const [sessionRevision, setSessionRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    void loadSession(signal).then(
      (authenticated) => {
        if (!signal.aborted) {
          setSessionStatus(authenticated ? "authenticated" : "unauthenticated");
        }
      },
      (error) => {
        if (signal.aborted) return;
        console.error("Error occurred while checking session:", error);
        setSessionStatus("error");
      },
    );
    return () => controller.abort();
  }, [loadSession, sessionRevision]);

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
        h="100dvh"
        px="pageGutter"
        pt="7"
        pb="calc(2rem + env(safe-area-inset-bottom))"
      >
        <HStack alignItems="center" justifyContent="space-between" mb="6">
          <Text as="h1" textStyle="pageTitle">
            なくしもの
          </Text>
          {(sessionStatus === "unauthenticated" || sessionStatus === "error") && (
            <PrimaryActionButton w="auto" onClick={() => void LoginModal.call()}>
              ログイン
            </PrimaryActionButton>
          )}
        </HStack>
        <ItemList key={sessionRevision} loadItems={loadItems} />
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
      <LoginModal
        onAuthenticated={() => {
          setSessionStatus("checking");
          setSessionRevision((revision) => revision + 1);
        }}
      />
    </>
  );
}
