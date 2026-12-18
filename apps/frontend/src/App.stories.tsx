import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box } from "@yamada-ui/react";
import { fn } from "storybook/test";
import { App } from "./App.tsx";

const meta = {
  title: "Registration/Entry",
  component: App,
  parameters: { layout: "fullscreen" },
  args: { onRegistrationDraft: fn() },
  decorators: [
    (Story) => (
      <Box w="full" maxW="appScreen" minH="100dvh" mx="auto">
        <Story />
      </Box>
    ),
  ],
} satisfies Meta<typeof App>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};
