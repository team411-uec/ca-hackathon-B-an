import { Field, Input, InputGroup, type InputProps } from "@yamada-ui/react";
import type { ReactNode } from "react";

type AreaNameInputProps = InputProps & {
  hideLabel?: boolean;
  endElement?: ReactNode;
};

export function AreaNameInput({
  disabled,
  invalid,
  hideLabel,
  endElement,
  ...inputProps
}: AreaNameInputProps) {
  const input = <Input placeholder="例：リビング" focusBorderColor="app.primary" {...inputProps} />;

  return (
    <Field.Root
      disabled={disabled}
      errorMessage="エリア名を入力してください"
      invalid={invalid}
      label="エリア名"
      labelProps={hideLabel ? { layerStyle: "visuallyHidden" } : undefined}
    >
      {endElement ? (
        <InputGroup.Root>
          {input}
          <InputGroup.Element placement="end" clickable>
            {endElement}
          </InputGroup.Element>
        </InputGroup.Root>
      ) : (
        input
      )}
    </Field.Root>
  );
}
