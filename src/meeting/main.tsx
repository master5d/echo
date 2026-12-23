import "../dev/installMockFirst"; // DEV: install Tauri mock before any platform() call (no-op in prod)
import "../dev/installMeetingDemo"; // DEV: browser smoke harness for the transcript demo (no-op in prod)
import React from "react";
import ReactDOM from "react-dom/client";
import MeetingCopilot from "./MeetingCopilot";
import "@/i18n";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <MeetingCopilot />
  </React.StrictMode>,
);
