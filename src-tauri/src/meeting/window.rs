//! Meeting Copilot (C3) — the floating panel window. Reveal-only: this module NEVER
//! starts capture; the panel's frontend gates consent and calls `start_meeting`.
use tauri::{AppHandle, Manager, WebviewWindowBuilder};

pub const COPILOT_LABEL: &str = "meeting_copilot";
const W: f64 = 380.0;
const H: f64 = 440.0;

/// Create (once) and reveal the meeting copilot panel: always-on-top, undecorated,
/// skips the taskbar, focusable + resizable. If it already exists, just show + focus it.
/// REVEAL ONLY — it does not start capture.
pub fn show_meeting_copilot(app: &AppHandle) {
    if let Some(win) = app.get_webview_window(COPILOT_LABEL) {
        let _ = win.show();
        let _ = win.set_focus();
        return;
    }
    let builder = WebviewWindowBuilder::new(
        app,
        COPILOT_LABEL,
        tauri::WebviewUrl::App("src/meeting/index.html".into()),
    )
    .title("Echo — meeting copilot")
    .inner_size(W, H)
    .min_inner_size(300.0, 240.0)
    .resizable(true)
    .decorations(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .visible(true);
    if let Err(e) = builder.build() {
        log::error!("meeting copilot window: {e}");
    }
}

/// Hide the panel (kept alive for re-reveal). No-op if it doesn't exist.
pub fn hide_meeting_copilot(app: &AppHandle) {
    if let Some(win) = app.get_webview_window(COPILOT_LABEL) {
        let _ = win.hide();
    }
}
