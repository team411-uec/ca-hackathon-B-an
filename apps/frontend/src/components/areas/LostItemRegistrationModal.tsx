import { Modal } from "@yamada-ui/react";
import { type ComponentProps, useRef, useState } from "react";
import { createCallable } from "react-call";
import { ApiError } from "../../client.ts";
import {
  prepareRegistrationAttempt,
  registerLostItem,
  type RegisteredItem,
  type RegistrationAttempt,
} from "../../query/registerLostItem.ts";
import { AreaCaptureFlow, type LostItemRegistrationDraft } from "./AreaCaptureFlow.tsx";

type RegistrationResult = RegisteredItem | "sign-in-required" | undefined;

export const LostItemRegistrationModal = createCallable<
  Pick<ComponentProps<typeof AreaCaptureFlow>, "areas">,
  RegistrationResult,
  { save?: typeof registerLostItem; onAuthenticationRequired?: () => void }
>(({ call, areas }) => {
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [signInRequired, setSignInRequired] = useState(false);
  const inFlight = useRef(false);
  const previousAttempt = useRef<RegistrationAttempt | undefined>(undefined);

  async function submit(draft: LostItemRegistrationDraft) {
    if (inFlight.current || signInRequired) return;
    inFlight.current = true;
    setSaving(true);
    setSaveError(undefined);

    const attempt = prepareRegistrationAttempt(draft, previousAttempt.current);
    previousAttempt.current = attempt;
    try {
      const save = call.root.save ?? registerLostItem;
      const saved = await save(attempt);
      call.end(saved);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        call.root.onAuthenticationRequired?.();
        setSignInRequired(true);
        setSaveError("ログインが必要です。ログインに戻ると今回の入力は破棄されます。");
      } else if (attempt.unconfirmedLocationId !== undefined) {
        setSaveError("登録結果を確認できませんでした。もう一度押すと、保存済みか確認します。");
      } else {
        setSaveError(
          error instanceof ApiError
            ? error.message
            : "通信に失敗しました。もう一度お試しください。",
        );
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  function close() {
    if (!inFlight.current) call.end(undefined);
  }

  return (
    <Modal.Root
      open
      onClose={close}
      closeOnOverlay={false}
      closeOnEsc={!saving}
      withCloseButton={false}
      size="full"
    >
      <Modal.Content minW="0" maxW="appScreen" borderWidth="0" bg="app.surface">
        <Modal.Title layerStyle="visuallyHidden">新規登録</Modal.Title>
        <Modal.Body alignItems="stretch" m="0" p="0">
          <AreaCaptureFlow
            areas={areas}
            onBackFromSelection={close}
            onSubmit={(draft) => void submit(draft)}
            saving={saving}
            saveError={saveError}
            onSignInAgain={signInRequired ? () => call.end("sign-in-required") : undefined}
          />
        </Modal.Body>
      </Modal.Content>
    </Modal.Root>
  );
});
