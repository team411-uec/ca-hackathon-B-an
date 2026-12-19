import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { useArgs } from "storybook/preview-api";
import { fn } from "storybook/test";
import entrywayPhoto from "../../stories/fixtures/entryway.jpg";
import livingRoomPhoto from "../../stories/fixtures/living-room.jpg";
import { ItemRegistrationForm } from "./ItemRegistrationForm.tsx";

const meta = {
  title: "Items/ItemRegistrationForm",
  component: ItemRegistrationForm,
  parameters: { layout: "fullscreen" },
  args: {
    imageUrl: entrywayPhoto,
    location: { name: "リビング", imageUrl: livingRoomPhoto },
    onNameChange: fn(),
    onBack: fn(),
    onRetake: fn(),
    onEditLocation: fn(),
    onNext: fn(),
  },
  render: function Render(args) {
    const [, updateArgs] = useArgs();

    return (
      <Box w="full" maxW="appScreen" mx="auto">
        <ItemRegistrationForm
          {...args}
          onNameChange={(name) => {
            args.onNameChange(name);
            updateArgs({ name, suggesting: false });
          }}
        />
      </Box>
    );
  },
} satisfies Meta<typeof ItemRegistrationForm>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EmptyName: Story = { args: { name: "" } };

export const Suggesting: Story = { args: { name: "", suggesting: true } };

export const Ready: Story = { args: { name: "家の鍵" } };

export const LongAreaName: Story = {
  args: {
    name: "家の鍵",
    location: {
      name: "リビングの窓際にある収納棚のいちばん上の引き出し",
      imageUrl: livingRoomPhoto,
    },
  },
};
