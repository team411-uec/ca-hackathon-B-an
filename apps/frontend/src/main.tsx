import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { UIProvider } from "@yamada-ui/react";
import { appTheme } from "./theme/index.ts";
import { App } from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <UIProvider theme={appTheme}>
      <App />
    </UIProvider>
  </StrictMode>,
);
