import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Image } from "@yamada-ui/react";
import { fn } from "storybook/test";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { CameraCaptureView } from "./CameraCaptureView.tsx";

const meta = {
  title: "Camera/CameraCaptureView",
  component: CameraCaptureView,
  parameters: { layout: "fullscreen" },
  args: {
    preview: (
      <Image src={livingRoomPhoto} alt="" display="block" boxSize="full" objectFit="cover" />
    ),
    onCapture: fn(),
    onClose: fn(),
  },
  decorators: [
    (Story) => (
      <Box w="full" maxW="appScreen" mx="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof CameraCaptureView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Area: Story = { args: { title: "エリアを撮影" } };
export const Item: Story = { args: { title: "ものを撮影" } };
