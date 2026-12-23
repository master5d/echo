//! Meeting Copilot (C1.4): start/stop/status Tauri commands + segment/state events,
//! plus the real worker-thread capture→VAD→ASR→session glue.
//!
//! Real-time discipline: the cpal `on_frame` callback (audio thread) ONLY sends a
//! `Vec<f32>` over an mpsc channel. A dedicated worker thread PER SOURCE consumes that
//! channel and runs the `Utterancer` + ASR loop, appending to the session and emitting
//! `SegmentEvent`. VAD/ASR never run on the audio thread.

use std::sync::{mpsc, Arc, Mutex};
use std::thread::JoinHandle;

use serde::{Deserialize, Serialize};
use specta::Type;
use tauri::{AppHandle, Manager, State};
use tauri_specta::Event;

use crate::meeting::analyze::{
    format_transcript, is_local_url, parse_analysis, prompt_for, schema_for, AnalysisMode,
    MeetingAnalysis,
};
use crate::meeting::capture::{start_capture, CaptureHandle};
use crate::meeting::session::{LiveTranscript, MeetingSession, Segment};
use crate::meeting::transcribe::{run_source, MeetingAsr, VadGate};
use crate::meeting::Source;
use crate::settings::{get_settings, write_settings};

// ── Engine / frame sizing ──────────────────────────────────────────────────────────
// SileroVad requires EXACTLY 480 samples per frame (16000 Hz * 30 ms / 1000). The capture
// layer resamples to `ENGINE_HZ` and re-chunks to `FRAME_SAMPLES`, so these MUST line up.
const ENGINE_HZ: usize = 16_000;
const FRAME_SAMPLES: usize = 480; // 30 ms @ 16 kHz — Silero's fixed frame size
const FRAME_MS: u64 = 30;
/// ~540 ms of trailing silence closes an utterance (18 * 30 ms).
const HANGOVER_FRAMES: usize = 18;

// ── Pure guards (TDD'd) ─────────────────────────────────────────────────────────────

/// Reject a double-start; otherwise begin the session. All branching lives here.
pub fn guard_start(
    sess: &MeetingSession,
    started_at: String,
    loopback_active: bool,
) -> Result<(), String> {
    if sess.is_active() {
        return Err("a meeting is already active".into());
    }
    sess.start(started_at, loopback_active);
    Ok(())
}

/// Finish the session (safe even when inactive — returns the final, deactivated transcript).
pub fn guard_stop(sess: &MeetingSession) -> LiveTranscript {
    sess.finish()
}

/// Snapshot the current state into a `MeetingStatus`.
pub fn status_of(sess: &MeetingSession) -> MeetingStatus {
    let snap = sess.snapshot();
    MeetingStatus {
        active: snap.active,
        loopback_active: snap.loopback_active,
        segment_count: snap.segments.len() as u32,
    }
}

// ── Event payloads + status (mirror managers::history event style) ──────────────────

#[derive(Clone, Debug, Serialize, Deserialize, Type, tauri_specta::Event)]
pub struct SegmentEvent {
    pub segment: Segment,
}

#[derive(Clone, Debug, Serialize, Deserialize, Type, tauri_specta::Event)]
pub struct MeetingStateEvent {
    pub active: bool,
    pub loopback_active: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize, Type)]
pub struct MeetingStatus {
    pub active: bool,
    pub loopback_active: bool,
    pub segment_count: u32,
}

// ── Real ASR adapter: delegates to the loaded streaming engine via TranscriptionManager ──
//
// `TranscriptionManager` is `Clone` + `Send` + `Sync` (all fields are `Arc<…>`), and it
// already serializes engine access behind its own mutex — so a single shared adapter is
// safe to share across both worker threads. `.transcribe(audio)` runs whichever engine the
// user loaded (MoonshineStreaming included) and returns the final text.
struct ManagerAsr {
    manager: Arc<crate::managers::transcription::TranscriptionManager>,
}

impl MeetingAsr for ManagerAsr {
    fn transcribe(&self, pcm: &[f32]) -> anyhow::Result<String> {
        // No model loaded yet → return empty (no segment emitted) rather than erroring.
        if !self.manager.is_model_loaded() && self.manager.get_current_model().is_none() {
            return Ok(String::new());
        }
        self.manager.transcribe(pcm.to_vec())
    }
}

// ── Real VAD adapter: wraps SmoothedVad(SileroVad) and exposes the boolean decision ──
struct SmoothedVadGate {
    inner: crate::audio_toolkit::vad::SmoothedVad,
}

impl VadGate for SmoothedVadGate {
    fn is_voice(&mut self, frame: &[f32]) -> bool {
        // A wrong-size frame or model error is treated as silence (never panics the worker).
        use crate::audio_toolkit::VoiceActivityDetector;
        self.inner.is_voice(frame).unwrap_or(false)
    }
}

/// Build one VAD gate (one per source). Mirrors the dictation path's SmoothedVad construction.
fn build_vad(app: &AppHandle) -> Result<Box<dyn VadGate + Send>, String> {
    let vad_path = app
        .path()
        .resolve(
            "resources/models/silero_vad_v4.onnx",
            tauri::path::BaseDirectory::Resource,
        )
        .map_err(|e| format!("failed to resolve VAD model path: {e}"))?;
    let silero = crate::audio_toolkit::SileroVad::new(
        vad_path.to_str().ok_or("VAD path is not valid UTF-8")?,
        0.3,
    )
    .map_err(|e| format!("failed to create SileroVad: {e}"))?;
    // (prefill, hangover, onset) mirror managers::audio::create_audio_recorder.
    let smoothed = crate::audio_toolkit::vad::SmoothedVad::new(Box::new(silero), 15, 15, 2);
    Ok(Box::new(SmoothedVadGate { inner: smoothed }))
}

// ── MeetingRuntime: managed state holding the live capture + worker threads ──────────

struct RunningCapture {
    capture: CaptureHandle,
    workers: Vec<JoinHandle<()>>,
}

#[derive(Default)]
pub struct MeetingRuntime {
    running: Mutex<Option<RunningCapture>>,
}

/// Spawn a per-source worker that drives the channel through the Utterancer + ASR and
/// appends emitted segments to the session, broadcasting each as a `SegmentEvent`.
fn spawn_worker(
    app: AppHandle,
    source: Source,
    rx: mpsc::Receiver<Vec<f32>>,
    vad: Box<dyn VadGate + Send>,
    asr: Arc<ManagerAsr>,
) -> JoinHandle<()> {
    std::thread::spawn(move || {
        // The managed MeetingSession lives in app state for the worker's lifetime.
        let sess = app.state::<MeetingSession>();
        run_source(
            source,
            vad,
            asr.as_ref(),
            FRAME_SAMPLES,
            FRAME_MS,
            HANGOVER_FRAMES,
            rx.into_iter(),
            |seg| {
                let id = sess.append(seg.source, seg.start_ms, seg.end_ms, seg.text.clone());
                if id != 0 {
                    let event = SegmentEvent {
                        segment: Segment { id, ..seg.clone() },
                    };
                    if let Err(e) = event.emit(&app) {
                        log::error!("meeting: failed to emit SegmentEvent: {e}");
                    }
                }
            },
        );
    })
}

/// Start the real capture pipeline. Returns whether system-audio (loopback) capture is active.
fn start_meeting_capture(app: &AppHandle) -> Result<bool, String> {
    let runtime = app.state::<MeetingRuntime>();
    let mut guard = runtime.running.lock().unwrap();
    if guard.is_some() {
        return Err("capture already running".into());
    }

    // One shared ASR adapter (TranscriptionManager serializes engine access internally).
    let manager = app
        .try_state::<Arc<crate::managers::transcription::TranscriptionManager>>()
        .ok_or("transcription manager not initialized")?
        .inner()
        .clone();
    let asr = Arc::new(ManagerAsr { manager });

    // One VAD + one channel + one worker per source.
    let (me_tx, me_rx) = mpsc::channel::<Vec<f32>>();
    let (others_tx, others_rx) = mpsc::channel::<Vec<f32>>();

    let me_vad = build_vad(app)?;
    let others_vad = build_vad(app)?;

    let mut workers = Vec::new();
    workers.push(spawn_worker(
        app.clone(),
        Source::Me,
        me_rx,
        me_vad,
        asr.clone(),
    ));
    workers.push(spawn_worker(
        app.clone(),
        Source::Others,
        others_rx,
        others_vad,
        asr.clone(),
    ));

    // cpal callback (audio thread): ONLY forward frames over the channel. Cheap + lock-free.
    let on_frame = move |source: Source, frame: &[f32]| {
        let tx = match source {
            Source::Me => &me_tx,
            Source::Others => &others_tx,
        };
        let _ = tx.send(frame.to_vec());
    };

    let capture = match start_capture(ENGINE_HZ, FRAME_SAMPLES, on_frame) {
        Ok(c) => c,
        Err(e) => {
            // Dropping the channels' Senders (held by `on_frame`, dropped on error here)
            // closes the receivers so the just-spawned workers flush and exit.
            for w in workers {
                let _ = w.join();
            }
            return Err(format!("failed to start capture: {e}"));
        }
    };

    let loopback_active = capture.loopback_active;
    *guard = Some(RunningCapture { capture, workers });
    Ok(loopback_active)
}

/// Stop the capture pipeline. Idempotent: a no-op when nothing is running.
fn stop_meeting_capture(app: &AppHandle) {
    let runtime = app.state::<MeetingRuntime>();
    let running = { runtime.running.lock().unwrap().take() };
    if let Some(RunningCapture { capture, workers }) = running {
        // Drop the CaptureHandle first → audio streams stop → no more sends → the per-source
        // channels close → each worker's `rx.into_iter()` ends, flushes its trailing partial,
        // and the thread exits.
        drop(capture);
        for w in workers {
            if let Err(e) = w.join() {
                log::warn!("meeting: worker thread join failed: {e:?}");
            }
        }
    }
}

// ── Tauri commands ──────────────────────────────────────────────────────────────────

#[tauri::command]
#[specta::specta]
pub async fn start_meeting(app: AppHandle, sess: State<'_, MeetingSession>) -> Result<(), String> {
    let started_at = chrono::Utc::now().to_rfc3339();
    let loopback_active = start_meeting_capture(&app)?;
    if let Err(e) = guard_start(&sess, started_at, loopback_active) {
        // Roll back capture so we don't leak a running pipeline on a rejected start.
        stop_meeting_capture(&app);
        return Err(e);
    }
    let _ = MeetingStateEvent {
        active: true,
        loopback_active,
    }
    .emit(&app);
    Ok(())
}

#[tauri::command]
#[specta::specta]
pub async fn stop_meeting(
    app: AppHandle,
    sess: State<'_, MeetingSession>,
) -> Result<LiveTranscript, String> {
    stop_meeting_capture(&app);
    let fin = guard_stop(&sess);
    let _ = MeetingStateEvent {
        active: false,
        loopback_active: fin.loopback_active,
    }
    .emit(&app);
    Ok(fin)
}

#[tauri::command]
#[specta::specta]
pub fn meeting_status(sess: State<'_, MeetingSession>) -> MeetingStatus {
    status_of(&sess)
}

/// Reveal the copilot panel (create-once). Reveal only — never starts capture.
#[tauri::command]
#[specta::specta]
pub fn show_meeting_copilot(app: AppHandle) {
    crate::meeting::window::show_meeting_copilot(&app);
}

/// Hide the copilot panel (kept alive for re-reveal).
#[tauri::command]
#[specta::specta]
pub fn hide_meeting_copilot(app: AppHandle) {
    crate::meeting::window::hide_meeting_copilot(&app);
}

/// Persist that the user has acknowledged the one-time recording-consent notice.
#[tauri::command]
#[specta::specta]
pub fn set_meeting_consent_acked(app: AppHandle) {
    let mut settings = get_settings(&app);
    settings.meeting_consent_acked = true;
    write_settings(&app, settings);
}

/// Persist the base URL of the optional council server.
#[tauri::command]
#[specta::specta]
pub fn set_council_url(app: AppHandle, url: String) {
    let mut settings = get_settings(&app);
    settings.council_url = url;
    write_settings(&app, settings);
}

/// Privacy/destination info for the active LLM provider (no secrets).
#[derive(Clone, Debug, Serialize, Deserialize, Type)]
pub struct LlmDestination {
    pub configured: bool,
    pub label: String,
    pub is_local: bool,
}

/// Analyze the current transcript into a Brief (Business) or SOAP (Session).
/// Reuses the active post-process LLM provider; no transcript is persisted.
#[tauri::command]
#[specta::specta]
pub async fn analyze_meeting(
    app: AppHandle,
    sess: State<'_, MeetingSession>,
    mode: AnalysisMode,
) -> Result<MeetingAnalysis, String> {
    let transcript = format_transcript(&sess.snapshot().segments);
    if transcript.trim().is_empty() {
        return Err("nothing to analyze yet".into());
    }

    let settings = crate::settings::get_settings(&app);
    let provider = settings
        .active_post_process_provider()
        .ok_or_else(|| "no LLM provider configured".to_string())?
        .clone();
    let api_key = settings
        .post_process_api_keys
        .get(&provider.id)
        .cloned()
        .unwrap_or_default();
    let model = settings
        .post_process_models
        .get(&provider.id)
        .cloned()
        .unwrap_or_default();
    if model.is_empty() {
        return Err("no LLM model configured for the active provider".into());
    }

    let json = crate::llm_client::send_chat_completion_with_schema(
        &provider,
        api_key,
        &model,
        transcript,
        Some(prompt_for(mode).to_string()),
        Some(schema_for(mode)),
        None,
        None,
    )
    .await?
    .ok_or_else(|| "empty analysis from LLM".to_string())?;

    parse_analysis(mode, &json)
}

/// Where would an analysis be sent? (active provider label + locality)
#[tauri::command]
#[specta::specta]
pub fn meeting_llm_destination(app: AppHandle) -> LlmDestination {
    let settings = crate::settings::get_settings(&app);
    match settings.active_post_process_provider() {
        Some(p) => {
            let model = settings
                .post_process_models
                .get(&p.id)
                .cloned()
                .unwrap_or_default();
            LlmDestination {
                configured: !model.is_empty(),
                label: format!("{} ({})", p.label, p.base_url),
                is_local: is_local_url(&p.base_url),
            }
        }
        None => LlmDestination {
            configured: false,
            label: String::new(),
            is_local: false,
        },
    }
}

/// Save the meeting as a markdown file under <capture_folder>/meetings/.
/// Deterministic metadata always written; LLM topical tags are best-effort (never block the save).
#[tauri::command]
#[specta::specta]
pub async fn save_meeting(
    app: AppHandle,
    sess: State<'_, MeetingSession>,
    mode: AnalysisMode,
    analysis: Option<MeetingAnalysis>,
) -> Result<String, String> {
    use crate::meeting::persist::{
        compute_meta, format_session_markdown, parse_tags, session_filename, tags_prompt,
        tags_schema,
    };

    let snap = sess.snapshot();
    let transcript = format_transcript(&snap.segments);
    if transcript.trim().is_empty() {
        return Err("nothing to save yet".into());
    }

    let settings = crate::settings::get_settings(&app);
    let folder = settings.capture_folder.trim().to_string();
    if folder.is_empty() {
        return Err("set a capture folder in Settings".into());
    }

    let now = chrono::Local::now();
    let mut meta = compute_meta(&snap, mode, now.to_rfc3339());

    // Best-effort tags — never blocks/fails the save.
    if let Some(provider) = settings.active_post_process_provider() {
        let api_key = settings
            .post_process_api_keys
            .get(&provider.id)
            .cloned()
            .unwrap_or_default();
        let model = settings
            .post_process_models
            .get(&provider.id)
            .cloned()
            .unwrap_or_default();
        if !model.is_empty() {
            if let Ok(Some(json)) = crate::llm_client::send_chat_completion_with_schema(
                provider,
                api_key,
                &model,
                transcript.clone(),
                Some(tags_prompt().to_string()),
                Some(tags_schema()),
                None,
                None,
            )
            .await
            {
                meta.tags = parse_tags(&json);
            }
        }
    }

    let md = format_session_markdown(&meta, &transcript, analysis.as_ref());
    let dir = std::path::Path::new(&folder).join("meetings");
    let name = session_filename(now, meta.meeting_type);
    let path = crate::capture::write_capture(&dir, &name, &md)
        .map_err(|e| format!("failed to write session: {e}"))?;
    Ok(path.to_string_lossy().into_owned())
}

/// Stream the opinions of the council server on `situation` (a SOAP, or the server transcript
/// when None). Emits a CouncilEvent per SSE frame. Loopback/practitioner; nothing persisted.
#[tauri::command]
#[specta::specta]
pub async fn consult_council(
    app: AppHandle,
    sess: State<'_, MeetingSession>,
    situation: Option<String>,
) -> Result<(), String> {
    use crate::meeting::council::{parse_sse_frame, split_frames, CouncilEvent};
    use futures_util::StreamExt;

    let situation = match situation {
        Some(s) if !s.trim().is_empty() => s,
        _ => {
            let t = format_transcript(&sess.snapshot().segments);
            if t.trim().is_empty() {
                return Err("nothing to consult on".into());
            }
            t
        }
    };

    let settings = crate::settings::get_settings(&app);
    let base = settings
        .council_url
        .trim()
        .trim_end_matches('/')
        .to_string();
    if base.is_empty() {
        return Err("council endpoint is not configured".into());
    }
    let url = format!("{base}/api/psych-council/stream");
    let body = serde_json::json!({
        "situation": situation,
        "specialist_ids": [],
        "mode": "practitioner",
        "ground_in_records": false,
    });

    // Stream: connect + idle timeout, no total deadline (a full council run is
    // long but steady); a stalled sidecar ends with an error, not a hang.
    let client = echo_core::http::streaming_builder(echo_core::http::COUNCIL_STREAM_IDLE_TIMEOUT)
        .build()
        .map_err(|e| format!("council: failed to build HTTP client: {e}"))?;
    let resp = client.post(&url).json(&body).send().await.map_err(|e| {
        format!(
            "council unavailable (is the council server running at {base}?): {}",
            echo_core::http::describe_error(&e)
        )
    })?;
    if !resp.status().is_success() {
        return Err(format!("council request failed: {}", resp.status()));
    }

    let mut stream = resp.bytes_stream();
    let mut buf = String::new();
    while let Some(chunk) = stream.next().await {
        let chunk = chunk.map_err(|e| {
            let msg = format!(
                "council stream error: {}",
                echo_core::http::describe_error(&e)
            );
            log::warn!("{msg}");
            msg
        })?;
        buf.push_str(&String::from_utf8_lossy(&chunk));
        let (frames, rest) = split_frames(&buf);
        buf = rest;
        for f in frames {
            if let Some(frame) = parse_sse_frame(&f) {
                let _ = (CouncilEvent { frame }).emit(&app);
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::meeting::session::MeetingSession;

    #[test]
    fn double_start_is_rejected_and_status_reflects_state() {
        let sess = MeetingSession::default();
        assert!(guard_start(&sess, "t0".into(), true).is_ok());
        assert!(guard_start(&sess, "t1".into(), true).is_err());
        let st = status_of(&sess);
        assert!(st.active);
        assert!(st.loopback_active);
    }

    #[test]
    fn stop_when_inactive_is_safe() {
        let sess = MeetingSession::default();
        let fin = guard_stop(&sess);
        assert!(!fin.active);
        assert_eq!(fin.segments.len(), 0);
    }
}
