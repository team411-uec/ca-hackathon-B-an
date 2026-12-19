import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { expect, fn } from "storybook/test";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { AreaCaptureFlow } from "./AreaCaptureFlow.tsx";

const meta = {
  title: "Areas/AreaCaptureFlow",
  component: AreaCaptureFlow,
  parameters: { layout: "fullscreen" },
  args: { onSubmit: fn(), onBackFromSelection: fn() },
  decorators: [
    (Story) => (
      <Box w="full" maxW="appScreen" mx="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof AreaCaptureFlow>;

export default meta;

type Story = StoryObj<typeof AreaCaptureFlow>;

export const Empty: Story = { args: { areas: [] } };

export const WithAreas: Story = {
  args: { areas: [{ id: 1, name: "リビング", image: { url: livingRoomPhoto } }] },
  play: async ({ canvas }) => {
    await canvas.findByRole("button", { name: "撮影画面を閉じる" });
    await expect(
      canvas.queryByRole("button", { name: "新しいエリアを撮影" }),
    ).not.toBeInTheDocument();
  },
};
