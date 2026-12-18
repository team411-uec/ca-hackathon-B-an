import type { Meta, StoryObj } from "@storybook/react-vite";
import { AreaNameInput } from "../components/areas/AreaNameInput.tsx";

const meta = {
  title: "Forms/AreaNameInput",
  component: AreaNameInput,
  parameters: { layout: "centered" },
} satisfies Meta<typeof AreaNameInput>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Invalid: Story = {
  args: { invalid: true },
};

export const Disabled: Story = {
  args: { disabled: true },
};
