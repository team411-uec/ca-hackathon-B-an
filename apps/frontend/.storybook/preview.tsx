import type { Preview } from "@storybook/react-vite";
import { UIProvider } from "@yamada-ui/react";
import { ItemPhotoContext } from "../src/components/items/useItemPhoto.ts";
import { appTheme } from "../src/theme/index.ts";

const mockItemPhoto = {
  uploadImageId: async () => "storybook-image",
  suggestItemName: async () => "家の鍵",
};

const preview: Preview = {
  decorators: [
    (Story) => (
      <UIProvider theme={appTheme}>
        <ItemPhotoContext.Provider value={mockItemPhoto}>
          <Story />
        </ItemPhotoContext.Provider>
      </UIProvider>
    ),
  ],
};

export default preview;
