import {
  Separator,
  Button,
  Card,
  Field,
  Heading,
  Input,
  PasswordInput,
  Text,
  VStack,
  HStack,
} from "@yamada-ui/react";
import { type SubmitEvent, useState } from "react";
import { apiClient } from "../../client.ts";
import { PrimaryActionButton } from "../ui/PrimaryActionButton.tsx";

type AuthMode = "signin" | "signup";

function submitCredentials(
  mode: AuthMode,
  credentials: { username: string; password: string },
): Promise<Response> {
  return apiClient.auth[mode].$post({ json: credentials });
}

type LoginCardProps = {
  authenticate?: typeof submitCredentials;
  onAuthenticated?: () => void;
};

export function LoginCard({ authenticate = submitCredentials, onAuthenticated }: LoginCardProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const [message, setMessage] = useState("");
  const isSignup = mode === "signup";
  const actionLabel = isSignup ? "新規登録" : "ログイン";

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    const username = String(data.get("username") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const validationErrors: typeof errors = {};
    if (!username || username.length > 100) {
      validationErrors.username = "ユーザー名を1〜100文字で入力してください";
    }
    if (password.length < 8 || password.length > 256) {
      validationErrors.password = "パスワードを8〜256文字で入力してください";
    }

    setErrors(validationErrors);
    setMessage("");
    if (validationErrors.username || validationErrors.password) return;

    setPending(true);
    try {
      const response = await authenticate(mode, { username, password });

      if (response.ok) {
        form.reset();
        setMessage(isSignup ? "アカウントを作成しました" : "ログインしました");
        onAuthenticated?.();
      } else if (isSignup && response.status === 409) {
        setErrors({ username: "このユーザー名はすでに使われています" });
      } else {
        setMessage(`${actionLabel}に失敗しました`);
      }
    } catch {
      setMessage("通信に失敗しました。もう一度お試しください");
    } finally {
      setPending(false);
    }
  }

  return (
    <Card.Root w="full">
      <Card.Header justifyContent="center">
        <Heading as="h2" textStyle="cardTitle">
          {actionLabel}
        </Heading>
      </Card.Header>
      <Card.Body alignItems="stretch">
        <form noValidate onSubmit={handleSubmit}>
          <VStack alignItems="stretch" gap="3">
            <Field.Root
              label="ユーザー名"
              invalid={Boolean(errors.username)}
              errorMessage={errors.username}
            >
              <Input
                name="username"
                disabled={pending}
                autoComplete="username"
                required
                maxLength={100}
                focusBorderColor="app.primary"
                onChange={() => {
                  if (errors.username) setErrors({ password: errors.password });
                }}
              />
            </Field.Root>
            <Field.Root
              key={mode}
              label="パスワード"
              invalid={Boolean(errors.password)}
              errorMessage={errors.password}
            >
              <PasswordInput
                name="password"
                disabled={pending}
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                minLength={8}
                maxLength={256}
                focusBorderColor="app.primary"
                onChange={() => {
                  if (errors.password) setErrors({ username: errors.username });
                }}
              />
            </Field.Root>
            <PrimaryActionButton type="submit" h="11" fontSize="sm" disabled={pending}>
              {actionLabel}
            </PrimaryActionButton>
            {message && <Text role="status">{message}</Text>}
          </VStack>
        </form>
        <HStack w="full" alignItems="center" gap="3">
          <Separator flex="1" borderBottom="1px solid" borderColor="app.border" />
          <Text flexShrink="0">または</Text>
          <Separator flex="1" borderBottom="1px solid" borderColor="app.border" />
        </HStack>
        <Button
          type="button"
          variant="ghost"
          alignSelf="center"
          disabled={pending}
          onClick={() => {
            setMode(isSignup ? "signin" : "signup");
            setErrors({});
            setMessage("");
          }}
        >
          {isSignup ? "ログインに戻る" : "アカウントの新規登録"}
        </Button>
      </Card.Body>
    </Card.Root>
  );
}
