import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { LocationPinPicker, type PinPosition } from "./LocationPinPicker.tsx";

const meta = {
  title: "Areas/LocationPinPicker",
  component: LocationPinPicker,
  parameters: { layout: "fullscreen" },
  args: { imageUrl: livingRoomPhoto, onPinChange: fn() },
  render: function Render(args) {
    const [, updateArgs] = useArgs();

    function handlePinChange(pin: PinPosition) {
      args.onPinChange(pin);
      updateArgs({ pin });
    }

    return (
      <Box w="full" maxW="appScreen" mx="auto" px="pageGutter" py="8">
        <LocationPinPicker {...args} onPinChange={handlePinChange} />
      </Box>
    );
  },
} satisfies Meta<typeof LocationPinPicker>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = { args: { pin: null } };
export const Placed: Story = { args: { pin: { x: 0.5, y: 0.5 } } };
