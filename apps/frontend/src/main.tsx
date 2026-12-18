import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Box, UIProvider } from "@yamada-ui/react";
import { appTheme } from "./theme/index.ts";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <UIProvider theme={appTheme}>
      <Box w="full" maxW="appScreen" minH="100dvh" mx="auto">
        <App />
      </Box>
    </UIProvider>
  </StrictMode>,
);
