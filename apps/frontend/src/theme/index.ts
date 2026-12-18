import { extendTheme } from "@yamada-ui/react";
import { appColors } from "./tokens.ts";

export const appTheme = extendTheme({
  fonts: {
    body: '"Noto Sans JP", system-ui, sans-serif',
  },
  sizes: {
    appScreen: "402px",
  },
  semanticTokens: {
    colors: { app: appColors },
    spaces: { pageGutter: "5" },
  },
  styles: {
    globalStyle: {
      ":host, body": {
        bg: "app.surface",
        color: "app.body",
      },
    },
    textStyles: {
      pageTitle: {
        color: "app.heading",
        fontFamily: "body",
        fontSize: "1.625rem",
        fontWeight: "bold",
      },
    },
  },
});
