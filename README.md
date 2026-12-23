# Echo

Echo is a desktop dictation app. Hold or press a hotkey, speak, and the text is typed into the
window you are working in. Speech recognition runs on your own computer. Echo is tuned for Russian,
English, and speech that mixes the two.

It is a fork of [Handy](https://github.com/cjpais/Handy) by CJ Pais, built with
[Tauri](https://tauri.app/) (Rust and React). It is not related to Amazon Echo.

## Status

- Released as source code only. There are no ready-made installers yet and no automatic updates:
  to use Echo, build it yourself.
- Developed and used on Windows x64. The macOS and Linux code comes from Handy and gets little testing.
- The interface is translated into 20 languages. Many code comments are in Russian.

## What it does

Works offline after you download a speech model, except where noted:

- **Dictation** into any window, with push-to-talk or toggle, a tray icon and a small recording overlay.
- **Text clean-up**: punctuation, capital letters, spoken lists, self-correction, custom words, snippets.
- **File transcription** in the app or on the command line: plain text, SRT, WebVTT, JSON, word timings
  (Whisper models), speaker labels.
- **Meeting panel** that transcribes the microphone and, on Windows, the system sound.
- **Read-back** of text with a local voice.
- **Speech practice**: 11 courses in Russian on voice, diction and public speaking, pace and filler-word
  statistics, a teleprompter, and a pitch display for singing.
- **Lingua Tutor** (LINGVÆTICA): a text dialogue, explained in Russian, for Church Slavonic, Sanskrit,
  Aramaic, Pali and Punjabi in Gurmukhi script. A short questionnaire sets the style of the answers.
  It needs a language model, see below.
- **History** of dictations, with a read-only MCP server for other tools.

Needs a language model that you choose (a local server such as Ollama or llama.cpp, or a cloud API
with your key): rewriting and translation commands, Write Mode, meeting summaries, course
feedback and the Lingua Tutor. These features do nothing until you set one up in the settings.

## What leaves your computer

There is no telemetry and no account. Echo connects to the network only for:

| Connection | When |
| --- | --- |
| Hugging Face and GitHub | you download a model, or use speaker labels for the first time |
| Your language model provider | you configured one and use a feature that needs it; the text is sent |
| Fish Audio | you entered a Fish Audio key and voice; the text to speak is sent |
| Your voice server | you set `ECHO_VOICE_SIDECAR_URL`; reference clips and text are sent |
| Your council server | you set `council_url` and ask for a consultation; the meeting text is sent |

## Requirements

- Windows 10 or 11 x64, macOS 10.15 or later, or a recent Linux
- [Rust](https://rustup.rs/) (`rust-toolchain.toml` selects version 1.99.1) and [Bun](https://bun.sh/)
- The [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your system, CMake, and the
  [Vulkan SDK](https://vulkan.lunarg.com/) on Windows and Linux
- [ffmpeg](https://ffmpeg.org/) on `PATH`, only for file transcription
- Disk space for models, from tens of megabytes to several gigabytes each. A GPU helps with large
  Whisper models; Parakeet also runs on a CPU.

## Build and run

```bash
git clone https://github.com/master5d/echo.git
cd echo
bun install --frozen-lockfile
bun run tauri dev      # run in development
bun run tauri build    # build the app and an installer for your own use
```

The first build compiles whisper.cpp and takes a while. [BUILD.md](BUILD.md) has the details,
including the Windows setup with LLVM and Ninja, Linux packages, and all file transcription options.

On first start, allow microphone access (and accessibility access on macOS), then pick a model:

| Model | Good for |
| --- | --- |
| Parakeet V3 | default choice: Russian, English and other European languages |
| Whisper Turbo | speech that switches between Russian and English; best with a GPU |
| GigaAM v3 | Russian only |

## Command line

```bash
echo --toggle-transcription                          # start or stop recording in the running app
echo --transcribe-file talk.mp4 -o talk.srt          # transcribe a file
echo --transcribe-file call.mp3 --diarize --format inline
echo --help
```

`echo` is also a shell built-in. Call the program by its path, for example
`src-tauri/target/release/echo`.

## Agent Bridge

The running app listens on `127.0.0.1:4123` so that local scripts can ask you a question in a small
panel. Requests need the bearer token from `agent_bridge_token` in the app data folder. Set
`agent_bridge_enabled` to `false` in `settings_store.json` to turn it off.
[skills/echo-ask/SKILL.md](skills/echo-ask/SKILL.md) describes the requests.

## Dictation history over MCP

`echo-history-mcp` is a separate program that lets an MCP client list, search and read your
dictations. It opens the database read-only and makes no network connections.

```bash
cd src-tauri
cargo build --release -p echo-history-mcp
```

It finds the database of the installed app by itself; `--db PATH` or `ECHO_HISTORY_DB` overrides that.

## Optional features

Both are off by default.

- **Cloned voice.** Set the environment variable `ECHO_VOICE_SIDECAR_URL`, for example
  `https://voice.example.com`, to a voice server you run. See [docs/voice-cloning.md](docs/voice-cloning.md).
- **Council.** In the "Session" mode of the meeting panel, Echo can send the text to a server that
  streams several opinions back. Set `council_url` in `settings_store.json`, for example
  `http://127.0.0.1:8000`. No such server is included. Echo sends a
  POST request to `/api/psych-council/stream`; `src-tauri/src/meeting/council.rs` shows the reply format.

App data folder: `%APPDATA%\io.github.master5d.echo` on Windows,
`~/Library/Application Support/io.github.master5d.echo` on macOS,
`~/.local/share/io.github.master5d.echo` on Linux.

## Tests

```bash
bun run build                       # type check and frontend build
bun run lint
bun run test:unit
bun run check:translations
bun run check:version
node scripts/check-models.mjs   # model list: public URLs and checksums; needs a git checkout
bunx playwright install chromium && bun run test:playwright

cd src-tauri
cargo test --locked -p echo-config -p echo-text -p echo-audio -p echo-voice -p echo-history-mcp
```

These need no microphone, model or network service. CI runs the same set; it does not build the desktop app.

## Limits

- Rewriting quality depends on the language model you connect. Self-correction and spoken lists are
  simple rules and make mistakes.
- Speech engines for a single language (GigaAM) write English words in Cyrillic.
- The pronunciation comparison and the Piper voices use eSpeak NG, which is included for Windows only.
- On Wayland, global hotkeys must be bound in your desktop environment to `echo --toggle-transcription`,
  and typing needs `wtype` or `dotool`; X11 needs `xdotool`.
- The Nix files are not checked in CI.
- Meeting summaries are drafts made by a language model. They are not medical advice.
- Known security limits are listed in [SECURITY.md](SECURITY.md).

Before you record other people, get their consent. Clone only voices you have permission to use.

## License

[MIT](LICENSE). Echo contains code from Handy, Copyright (c) 2025 CJ Pais; see [NOTICE](NOTICE).
Other components, among them the GPL-licensed eSpeak NG program, are listed in
[THIRD_PARTY.md](THIRD_PARTY.md). Models have their own licenses. The course texts in `src/courses`
were written by the maintainer and are under the same MIT License.

The Lingua Tutor is not the maintainer's own work: the LINGVÆTICA method, the persona text and the
questionnaire were contributed by an independent author and are published under the MIT License with
the author's permission. The author's name is available from the maintainer on request.

More: [architecture](docs/architecture.md), [contributing](CONTRIBUTING.md).
