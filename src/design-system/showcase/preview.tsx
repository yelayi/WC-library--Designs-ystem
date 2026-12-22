/**
 * Dev-only entry: the design system plus the real library screens (eBill, channel forms,
 * common components). Open http://localhost:3003/wc/design-system.html while `npm run dev` runs.
 * Not part of the library build.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../../index.css";
import { ThemeProvider } from "../../theme/ThemeProvider";
import { LanguageProvider } from "../../language/LanguageContext";
import { installPreviewNetwork } from "./preview/previewNetwork";
import { PreviewApp } from "./preview/PreviewApp";

// Before anything renders: answer the permission lookup locally and capture all writes.
installPreviewNetwork();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider allowFOUC>
      <LanguageProvider app="octosuite">
        <PreviewApp />
      </LanguageProvider>
    </ThemeProvider>
  </StrictMode>,
);
