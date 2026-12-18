import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { fn } from "storybook/test";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { AreaCaptureFlow } from "./AreaCaptureFlow.tsx";

const meta = {
  title: "Areas/AreaCaptureFlow",
  component: AreaCaptureFlow,
  parameters: { layout: "fullscreen" },
  args: { onSubmit: fn() },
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
};
