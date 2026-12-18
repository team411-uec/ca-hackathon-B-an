import type { Meta, StoryObj } from "@storybook/react-vite";
import { AreaNameOverlay } from "./AreaNameOverlay.tsx";

const meta = {
  title: "Areas/AreaNameOverlay",
  component: AreaNameOverlay,
  parameters: { layout: "centered" },
} satisfies Meta<typeof AreaNameOverlay>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {};

export const Confirmed: Story = {
  args: { initialName: "玄関" },
};
