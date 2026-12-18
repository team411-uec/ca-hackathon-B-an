import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  // Storybook's automatic prop extraction does not support TypeScript 7.0.
  features: { docgenServer: false },
  typescript: { reactDocgen: false },
};

export default config;
