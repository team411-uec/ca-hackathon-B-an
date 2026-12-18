import { apiClient, type Areas } from "./client.ts";
import { useState } from "react";
import { getAreas } from "./query/areas.ts";
import { Flex, PlusIcon, Text } from "@yamada-ui/react";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";

export function App() {
  const areasPromise = getAreas();
  
  const onClickNewRegistration = async () => {
    try {
      const areas = await getAreas();
      void LostItemRegistrationModal.call({ areas });
    } catch (error) {
      console.error("Error occurred while fetching areas:", error);
    }
  };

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
          onClick={onClickNewRegistration}
        >
          新規登録
        </PrimaryActionButton>
      </Flex>

      <LostItemRegistrationModal />
    </>
  );
}
