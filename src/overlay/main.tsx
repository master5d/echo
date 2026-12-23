import "../dev/installMockFirst"; // DEV: install Tauri mock before any platform() call (no-op in prod)
import "../dev/installOverlayDemo"; // DEV: browser smoke cycler for the pill states (no-op in prod)
import React from "react";
import ReactDOM from "react-dom/client";
import RecordingOverlay from "./RecordingOverlay";
import "@/i18n";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <RecordingOverlay />
  </React.StrictMode>,
);
