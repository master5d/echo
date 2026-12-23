# Architecture

Echo is a Tauri 2 application: a Rust backend and several React windows.

## Path of a dictation

1. A global hotkey, the tray or the command line starts a recording (`src-tauri/src/shortcut`).
2. `transcription_coordinator.rs` runs recording, transcription and pasting one after another, so two
   dictations never overlap.
3. `echo-audio` captures the microphone, resamples to 16 kHz and removes silence with Silero VAD.
4. `echo-core` runs the selected model.
5. `actions.rs` cleans the text with the rules from `echo-text` and, if configured, a language model.
6. `platform/clipboard.rs` types or pastes the text into the active window.

## Backend: `src-tauri/src`

| Module | Purpose |
| --- | --- |
| `managers/` | microphone and history |
| `shortcut/` | hotkeys and most settings commands |
| `platform/` | clipboard, typing, tray, overlay, sounds |
| `meeting/` | meeting capture, live transcript, summaries, saving |
| `tts/`, `voice_bridge.rs` | reading text aloud |
| `agent_bridge/` | HTTP server on loopback for questions from local scripts |
| `commands/` | the other commands the interface calls |
| `cli*.rs`, `file_transcription.rs`, `diarization.rs` | command line and file transcription |

## Crates: `src-tauri/crates`

They do not depend on Tauri, so their tests run without the app.

| Crate | Purpose |
| --- | --- |
| `echo-config` | settings, defaults, checks of paths that come from the interface |
| `echo-text` | punctuation, voice commands, transcript formats, phoneme comparison |
| `echo-audio` | capture, VAD, levels and spectrum |
| `echo-core` | model list, downloads, inference |
| `echo-voice` | voice profiles, routing between engines, client of the optional voice server |
| `echo-voice-local` | Piper and Kitten voices with eSpeak NG as a subprocess |
| `echo-voice-supertonic` | Supertonic voice |
| `echo-history-mcp` | separate read-only MCP server for the history database |

Kitten TTS is not in the model list because it has no public download in the format Echo reads.

## Frontend: `src`

- `shell/`: the main window in three layouts; `components/settings/`: settings and tools.
- `overlay/`, `meeting/`, `agent-panel/`: separate windows with their own entry points.
- `courses/`, `practice/`: speech courses, daily practice.
- `lingua/`: the Lingua Tutor; the prompt is in `src-tauri/src/commands/lingua.rs`.
- `stores/`: state (zustand); `bindings.ts`: generated types of the Rust commands.
- `dev/`: a mock backend for work in a normal browser. Start it with
  `VITE_TAURI_MOCK=1 bunx vite --port 1421`. It is not part of production builds.

## Models

`src-tauri/resources/models.json` lists every model with its source, license, size and SHA-256. The app
checks the hash after a download.
