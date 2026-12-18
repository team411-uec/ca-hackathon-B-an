import type { Preview } from "@storybook/react-vite";
import { UIProvider } from "@yamada-ui/react";
import { appTheme } from "../src/theme/index.ts";

const preview: Preview = {
  decorators: [
    (Story) => (
      <UIProvider theme={appTheme}>
        <Story />
      </UIProvider>
    ),
  ],
};

export default preview;
