import { Modal } from "@yamada-ui/react";
import type { ComponentProps } from "react";
import { createCallable } from "react-call";
import { AreaCaptureFlow, type LostItemRegistrationDraft } from "./AreaCaptureFlow.tsx";

export const LostItemRegistrationModal = createCallable<
  void,
  LostItemRegistrationDraft | undefined,
  Pick<ComponentProps<typeof AreaCaptureFlow>, "areas">
>(({ call }) => (
  <Modal.Root
    open
    onClose={() => call.end(undefined)}
    closeOnOverlay={false}
    withCloseButton={false}
    size="full"
  >
    <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
      <Modal.Title layerStyle="visuallyHidden">新規登録</Modal.Title>
      <Modal.Body alignItems="stretch" m="0" p="0">
        <AreaCaptureFlow
          areas={call.root.areas}
          onBackFromSelection={() => call.end(undefined)}
          onSubmit={call.end}
        />
      </Modal.Body>
    </Modal.Content>
  </Modal.Root>
));
