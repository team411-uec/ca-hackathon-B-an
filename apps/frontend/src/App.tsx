import { Flex, PlusIcon, Text, HStack } from "@yamada-ui/react";
import { LostItemRegistrationModal } from "./components/areas/LostItemRegistrationModal.tsx";
import { LoginModal } from "./components/login/LoginModal.tsx";
import { PrimaryActionButton } from "./components/ui/PrimaryActionButton.tsx";

export function App() {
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
        <HStack alignItems="center" justifyContent="space-between" mb="6">
          <Text as="h1" textStyle="pageTitle">
            なくしもの
          </Text>
          <PrimaryActionButton 
            w="auto"
            onClick={() => void LoginModal.call()}
          >
            ログイン
          </PrimaryActionButton>
        </HStack>
        <PrimaryActionButton
          mt="auto"
          startIcon={<PlusIcon boxSize="5" aria-hidden="true" />}
          onClick={() => void LostItemRegistrationModal.call()}
        >
          新規登録
        </PrimaryActionButton>
      </Flex>

      <LostItemRegistrationModal areas={[]} />
      <LoginModal />
    </>
  );
}
