import type { Meta, StoryObj } from "@storybook/react-vite";
import { Field, Input } from "@yamada-ui/react";

const meta = {
  title: "Forms/AreaNameInput",
  component: Input,
  parameters: { layout: "centered" },
  args: {
    placeholder: "例：リビング",
    focusBorderColor: "app.primary",
  },
  render: ({ disabled, invalid, ...args }) => (
    <Field.Root
      disabled={disabled}
      errorMessage="エリア名を入力してください"
      invalid={invalid}
      label="エリア名"
    >
      <Input {...args} />
    </Field.Root>
  ),
} satisfies Meta<typeof Input>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Invalid: Story = {
  args: { invalid: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
