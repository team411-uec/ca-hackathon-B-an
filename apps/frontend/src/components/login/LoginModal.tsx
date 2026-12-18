import { ArrowLeftIcon, IconButton, Modal } from "@yamada-ui/react";
import { createCallable } from "react-call";
import { LoginCard } from "./LoginCard.tsx";

type LoginModalProps = { onAuthenticated: () => void };

export const LoginModal = createCallable<void, void, LoginModalProps>(({ call }) => (
  <Modal.Root
    open
    onClose={() => call.end()}
    closeOnOverlay={false}
    withCloseButton={false}
    size="full"
  >
    <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
      <Modal.Title layerStyle="visuallyHidden">ログイン</Modal.Title>
      <IconButton
        type="button"
        aria-label="アイテム一覧に戻る"
        icon={<ArrowLeftIcon aria-hidden="true" />}
        variant="ghost"
        boxSize="10"
        rounded="full"
        color="app.heading"
        mt="5"
        ms="pageGutter"
        alignSelf="flex-start"
        onClick={() => call.end()}
      />
      <Modal.Body display="flex" alignItems="center" justifyContent="center" flex="1" pb="16">
        <LoginCard
          onAuthenticated={() => {
            call.root.onAuthenticated();
            call.end();
          }}
        />
      </Modal.Body>
    </Modal.Content>
  </Modal.Root>
));
