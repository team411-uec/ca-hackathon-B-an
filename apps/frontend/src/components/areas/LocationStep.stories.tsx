import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, CheckIcon } from "@yamada-ui/react";
import { fn } from "storybook/test";
import entryway from "../../stories/fixtures/entryway.jpg";
import livingRoom from "../../stories/fixtures/living-room.jpg";
import { LocationStep } from "./LocationStep.tsx";

const meta = {
  title: "Areas/LocationStep",
  component: LocationStep,
  parameters: { layout: "fullscreen" },
  args: {
    title: "あるべき場所",
    action: "登録",
    actionIcon: <CheckIcon boxSize="5" aria-hidden="true" />,
    areas: [{ id: 1, name: "玄関", image: { url: entryway } }],
    item: { name: "家の鍵", image: { url: livingRoom } },
    onBack: fn(),
    onConfirm: fn(),
  },
  decorators: [
    (Story) => (
      <Box w="full" maxW="appScreen" mx="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof LocationStep>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChooseArea: Story = {};

export const ReadyToRegister: Story = {
  args: {
    initial: { area: { kind: "existing", areaId: 1 }, pin: { x: 0.42, y: 0.65 } },
  },
};
