import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Box } from "@yamada-ui/react";
import entrywayPhoto from "../../stories/fixtures/entryway.jpg";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { AreaPicker } from "./AreaPicker.tsx";

const meta = {
  title: "Areas/AreaPicker",
  component: AreaPicker,
  parameters: { layout: "fullscreen" },
  args: { onSelectArea: fn(), onStartCapture: fn() },
  render: (args) => (
    <Box w="full" maxW="appScreen" mx="auto" py="8">
      <AreaPicker {...args} />
    </Box>
  ),
} satisfies Meta<typeof AreaPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithAreas: Story = {
  args: {
    areas: [
      { id: 1, name: "リビング", image: { url: livingRoomPhoto } },
      { id: 2, name: "玄関", image: { url: entrywayPhoto } },
    ],
  },
};

export const Empty: Story = {
  args: { areas: [] },
};

export const CapturedAreaOnly: Story = {
  args: {
    areas: [],
    capturedArea: { name: "リビング", imageUrl: livingRoomPhoto, onSelect: fn() },
  },
};

export const CapturedAndSavedAreas: Story = {
  args: {
    areas: [{ id: 1, name: "玄関", image: { url: entrywayPhoto } }],
    capturedArea: { name: "リビング", imageUrl: livingRoomPhoto, onSelect: fn() },
  },
};
