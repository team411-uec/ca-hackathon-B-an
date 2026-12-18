import { Field, Input, type InputProps } from "@yamada-ui/react";

export function AreaNameInput({ disabled, invalid, ...inputProps }: InputProps) {
  return (
    <Field.Root
      disabled={disabled}
      errorMessage="エリア名を入力してください"
      invalid={invalid}
      label="エリア名"
    >
      <Input placeholder="例：リビング" focusBorderColor="app.primary" {...inputProps} />
    </Field.Root>
  );
}
