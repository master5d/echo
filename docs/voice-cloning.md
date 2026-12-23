# Cloned voice

Echo can read text aloud in a cloned voice. Synthesis runs on a server that you provide; this
repository does not include one. Without a server, Echo uses a local voice or the system voice.

Create voice profiles only from recordings you own or have clear permission to clone.

## Setup

1. Set `ECHO_VOICE_SIDECAR_URL` before you start Echo, for example `https://voice.example.com`.
   Use HTTPS or a loopback address: Echo sends the reference clip and the text to this server and does
   not add any authentication.
2. Create a profile from one or more clean clips of 10 to 30 seconds:

   ```
   echo --voice-add "Alice" --ref clip.wav [--ref-text "exact transcript"] [--voice-lang ru|en|mixed]
   ```

   Without `--ref-text`, Echo transcribes the clip itself.
3. In `settings_store.json`, set `tts_voice_mode` to `cloned` and `tts_voice_profile` to the profile id.

`echo --voice-list` and `echo --voice-remove <id>` manage profiles. They are stored in the `voices`
folder of the app data folder.

## Narration

```
echo --narrate lesson.md --voice alice [--out lesson.wav] [--tier auto|local|sidecar]
```

Echo removes code blocks and bare links, splits the text into short pieces and joins the results into
one WAV file. Finished pieces are cached, so an interrupted run continues where it stopped.

## Server API

| Request | Answer |
| --- | --- |
| `GET /health` | any success status when the server is ready |
| `POST /v1/voices`, multipart: `voice_id`, `transcript`, `audio` (WAV) | success status |
| `POST /v1/audio/speech`, JSON: `input`, `voice`, `response_format: "wav"` | a WAV file |
| `POST /v1/audio/speech/stream`, JSON: `input`, `voice` | a PCM stream |

The stream starts with 10 bytes: `EPCM`, the sample rate as a little-endian u32 (24000), the channel
count as u8 (1) and the bits per sample as u8 (16). Signed 16-bit little-endian samples follow.
The client code is in `src-tauri/crates/echo-voice/src/sidecar.rs` and `pcm.rs`.

If a request fails, Echo falls back to the local voice and then to the system voice.
