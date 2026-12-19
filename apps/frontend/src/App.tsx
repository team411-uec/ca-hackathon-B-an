import { Flex, HStack, PlusIcon, Text } from "@yamada-ui/react";
import { useEffect, useRef, useState } from "react";
import { ApiError } from "./client.ts";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { ItemDetailModal } from "./components/items/ItemDetailModal.tsx";
import { ItemList, type ItemListProps } from "./components/items/ItemList.tsx";
import { LoginModal } from "./components/login/LoginModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";
import type { FoundLocationService } from "./foundLocations.ts";
import { getAreas } from "./query/areas.ts";
import { checkSession } from "./query/auth.ts";
import type { RegisteredItem, registerLostItem } from "./query/registerLostItem.ts";

type AppProps = ItemListProps & {
  locationService?: FoundLocationService;
  loadSession?: typeof checkSession;
  loadAreas?: typeof getAreas;
  saveItem?: typeof registerLostItem;
  onRegistered?: (item: RegisteredItem) => void;
};

export function App({
  loadItems,
  locationService,
  loadSession = checkSession,
  loadAreas = getAreas,
  saveItem,
  onRegistered,
}: AppProps) {
  const [sessionStatus, setSessionStatus] = useState<
    "checking" | "authenticated" | "unauthenticated" | "error"
  >("checking");
  const [sessionRevision, setSessionRevision] = useState(0);
  const [listVersion, setListVersion] = useState(0);
  const [loadingAreas, setLoadingAreas] = useState(false);
  const [feedback, setFeedback] = useState<{ role: "alert" | "status"; text: string }>();
  const registrationActive = useRef(false);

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
    if (registrationActive.current) return;
    registrationActive.current = true;
    setFeedback(undefined);
    setLoadingAreas(true);

    try {
      let areas;
      try {
        areas = await loadAreas();
        setSessionStatus("authenticated");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          setSessionStatus("unauthenticated");
          setFeedback({ role: "alert", text: "ログインしてから新規登録してください。" });
        } else {
          setFeedback({
            role: "alert",
            text: "エリアを読み込めませんでした。もう一度「新規登録」を押してください。",
          });
        }
        return;
      } finally {
        setLoadingAreas(false);
      }

      const result = await LostItemRegistrationModal.call({ areas });
      if (!result) return;
      if (result === "sign-in-required") {
        await LoginModal.call();
        return;
      }
      if (result === "incomplete") {
        setListVersion((version) => version + 1);
        setFeedback({
          role: "alert",
          text: "登録結果を一覧で確認し、見つけた場所が未登録の場合は詳細画面から追加してください。",
        });
        return;
      }

      setFeedback({ role: "status", text: "なくしものを登録しました。" });
      setListVersion((version) => version + 1);
      onRegistered?.(result);
    } finally {
      registrationActive.current = false;
    }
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
            <PrimaryActionButton
              w="auto"
              disabled={loadingAreas}
              onClick={() => void LoginModal.call()}
            >
              ログイン
            </PrimaryActionButton>
          )}
        </HStack>
        {feedback && (
          <Text role={feedback.role} color={feedback.role === "alert" ? "red.700" : "app.body"}>
            {feedback.text}
          </Text>
        )}
        <ItemList key={`${sessionRevision}-${listVersion}`} loadItems={loadItems} />
        <PrimaryActionButton
          mt="auto"
          startIcon={<PlusIcon boxSize="5" aria-hidden="true" />}
          loading={loadingAreas}
          disabled={loadingAreas}
          onClick={() => void startRegistration()}
        >
          新規登録
        </PrimaryActionButton>
      </Flex>

      <ItemDetailModal service={locationService} />
      <LostItemRegistrationModal
        save={saveItem}
        onAuthenticationRequired={() => setSessionStatus("unauthenticated")}
      />
      <LoginModal
        onAuthenticated={() => {
          setSessionStatus("checking");
          setSessionRevision((revision) => revision + 1);
          setFeedback(undefined);
        }}
      />
    </>
  );
}
