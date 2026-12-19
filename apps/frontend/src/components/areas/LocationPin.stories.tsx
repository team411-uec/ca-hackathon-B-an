import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Image } from "@yamada-ui/react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import livingRoom from "../../stories/fixtures/living-room.jpg";
import { LocationPin } from "./LocationPin.tsx";

const meta = {
  title: "Areas/LocationPin",
  component: LocationPin,
  args: { pin: { x: 0.52, y: 0.59 }, foundCount: 1, selected: false, onSelect: fn() },
  render: function Render(args) {
    const [, updateArgs] = useArgs();
    return (
      <Box position="relative" w="full" maxW="appScreen" mx="auto">
        <Image src={livingRoom} alt="" display="block" w="full" />
        <LocationPin
          {...args}
          onSelect={() => {
            args.onSelect?.();
            updateArgs({ selected: !args.selected });
          }}
        />
      </Box>
    );
  },
} satisfies Meta<typeof LocationPin>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const MultipleFinds: Story = { args: { foundCount: 3 } };
export const Selected: Story = { args: { foundCount: 3, selected: true } };
export const LargeCount: Story = { args: { foundCount: 123 } };
