import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { Box } from "@yamada-ui/react";
import entrywayPhoto from "../../stories/fixtures/entryway.jpg";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { AreaSelectCard } from "./AreaSelectCard.tsx";

const meta = {
  title: "Areas/AreaSelectCard",
  component: AreaSelectCard,
  parameters: { layout: "fullscreen" },
  args: { onSelect: fn() },
  render: (args) => (
    <Box w="full" maxW="appScreen" mx="auto" px="pageGutter" py="4">
      <AreaSelectCard {...args} />
    </Box>
  ),
} satisfies Meta<typeof AreaSelectCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LivingRoom: Story = {
  args: { name: "リビング", imageUrl: livingRoomPhoto },
};

export const Entryway: Story = {
  args: { name: "玄関", imageUrl: entrywayPhoto },
};
