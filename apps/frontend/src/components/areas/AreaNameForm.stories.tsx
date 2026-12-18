import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { AreaNameForm } from "./AreaNameForm.tsx";

const meta = {
  title: "Forms/AreaNameForm",
  component: AreaNameForm,
  parameters: { layout: "centered" },
  args: { onConfirm: fn() },
} satisfies Meta<typeof AreaNameForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
