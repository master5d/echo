import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { commands, events } from "@/bindings";
import type { MeetingAnalysis } from "@/bindings";
import {
  decideMount,
  appendRow,
  sourceMode,
  formatElapsed,
  type Row,
} from "./copilotLogic";
import {
  toCopyText,
  canAnalyze,
  showSessionWarning,
  canSave,
} from "./analysisView";
import {
  councilSituation,
  applyCouncilEvent,
  emptyCouncil,
  isLocalCouncil,
  type CouncilState,
} from "./councilView";
import LiveView from "./LiveView";
import DocumentView from "./DocumentHero";
import { selectView, toggleChecked } from "./documentView";
import "./MeetingCopilot.css";

type Phase = "loading" | "consent" | "recording" | "ended" | "error";
type Mode = "business" | "session";

export default function MeetingCopilot() {
  const { t } = useTranslation();
  const [phase, setPhase] = useState<Phase>("loading");
  const [rows, setRows] = useState<Row[]>([]);
  const [loopbackActive, setLoopbackActive] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const startedAtRef = useRef<number | null>(null);

  // C4 analysis state
  const [mode, setMode] = useState<Mode>("business");
  const [analysis, setAnalysis] = useState<MeetingAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [destLabel, setDestLabel] = useState<string>("");
  const [destLocal, setDestLocal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedPath, setSavedPath] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [council, setCouncil] = useState<CouncilState>(emptyCouncil);
  const [consulting, setConsulting] = useState(false);
  const [councilUrl, setCouncilUrl] = useState("");
  const [checked, setChecked] = useState<ReadonlySet<string>>(new Set());

  const beginCapture = async () => {
    const res = await commands.startMeeting();
    if (res.status === "error") {
      setPhase("error");
      return;
    }
    startedAtRef.current = Date.now();
    setPhase("recording");
  };

  useEffect(() => {
    (async () => {
      const status = await commands.meetingStatus();
      const settings = await commands.getAppSettings();
      const consentAcked =
        settings.status === "ok"
          ? !!settings.data.meeting_consent_acked
          : false;
      if (settings.status === "ok")
        setCouncilUrl(settings.data.council_url ?? "");
      const d = decideMount(status, consentAcked);
      setLoopbackActive(d.loopbackActive);
      try {
        const dest = await commands.meetingLlmDestination();
        setDestLabel(dest.label);
        setDestLocal(dest.is_local);
      } catch {
        /* destination line is best-effort */
      }
      if (d.action === "reattach") {
        startedAtRef.current = Date.now();
        setPhase("recording");
      } else if (d.action === "consent") {
        setPhase("consent");
      } else {
        await beginCapture();
      }
    })();
  }, []);

  useEffect(() => {
    const unSeg = events.segmentEvent.listen((e) => {
      setRows((prev) => appendRow(prev, e.payload.segment, 200));
    });
    const unState = events.meetingStateEvent.listen((e) => {
      setLoopbackActive(e.payload.loopback_active);
      if (!e.payload.active) setPhase((p) => (p === "error" ? p : "ended"));
    });
    return () => {
      unSeg.then((f) => f());
      unState.then((f) => f());
    };
  }, []);

  useEffect(() => {
    const un = events.councilEvent.listen((e) => {
      setCouncil((s) => applyCouncilEvent(s, e.payload.frame));
      if (e.payload.frame.kind === "done" || e.payload.frame.kind === "error") {
        setConsulting(false);
      }
    });
    return () => {
      un.then((f) => f());
    };
  }, []);

  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => {
      if (startedAtRef.current !== null) {
        setElapsedMs(Date.now() - startedAtRef.current);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

  const acceptConsent = async () => {
    await commands.setMeetingConsentAcked();
    await beginCapture();
  };
  const cancelConsent = async () => {
    await commands.hideMeetingCopilot();
  };
  const stop = async () => {
    await commands.stopMeeting();
    await commands.hideMeetingCopilot();
  };
  const close = async () => {
    await commands.hideMeetingCopilot();
  };

  const runAnalyze = async () => {
    if (!canAnalyze(rows.length, analyzing)) return;
    setAnalyzing(true);
    setAnalysisError(null);
    setCopied(false);
    setChecked(new Set());
    const res = await commands.analyzeMeeting(mode);
    if (res.status === "ok") {
      setAnalysis(res.data);
    } else {
      setAnalysis(null);
      setAnalysisError(res.error);
    }
    setAnalyzing(false);
  };

  const copyAnalysis = async () => {
    if (!analysis) return;
    try {
      await navigator.clipboard.writeText(toCopyText(analysis));
      setCopied(true);
    } catch {
      /* clipboard best-effort */
    }
  };

  const switchMode = (m: Mode) => {
    if (m === mode) return;
    setMode(m);
    setAnalysis(null);
    setAnalysisError(null);
  };

  const toggleCheck = (key: string) => setChecked((c) => toggleChecked(c, key));

  const runSave = async () => {
    if (!canSave(rows.length) || saving) return;
    setSaving(true);
    setSaveError(null);
    setSavedPath(null);
    const res = await commands.saveMeeting(mode, analysis);
    if (res.status === "ok") {
      setSavedPath(res.data);
    } else {
      setSaveError(res.error);
    }
    setSaving(false);
  };

  const runConsult = async () => {
    if (consulting) return;
    setCouncil(emptyCouncil);
    setConsulting(true);
    const res = await commands.consultCouncil(councilSituation(analysis));
    if (res.status === "error") {
      setCouncil((s) => ({ ...s, error: res.error, done: true }));
      setConsulting(false);
    }
  };

  if (phase === "consent") {
    return (
      <div className="mc-root mc-consent">
        <div className="mc-consent-title">
          {t("meetingCopilot.consentTitle")}
        </div>
        <div className="mc-consent-body">{t("meetingCopilot.consentBody")}</div>
        <div className="mc-consent-actions">
          <button className="mc-btn mc-btn-ghost" onClick={cancelConsent}>
            {t("meetingCopilot.consentCancel")}
          </button>
          <button className="mc-btn mc-btn-primary" onClick={acceptConsent}>
            {t("meetingCopilot.consentAccept")}
          </button>
        </div>
      </div>
    );
  }

  if (phase === "error") {
    return (
      <div className="mc-root mc-error">
        <div className="mc-error-msg">{t("meetingCopilot.error")}</div>
        <button className="mc-btn mc-btn-ghost" onClick={close}>
          {t("meetingCopilot.close")}
        </button>
      </div>
    );
  }

  const isRecording = phase === "recording";
  const modeKey = sourceMode(loopbackActive);
  const warn = showSessionWarning(mode, destLocal);
  const view = selectView(phase);

  if (view === "live" || view === "loading") {
    return (
      <LiveView
        isRecording={isRecording}
        elapsedMs={elapsedMs}
        modeKey={modeKey}
        rows={rows}
        onStop={stop}
        onClose={close}
      />
    );
  }

  return (
    <DocumentView
      mode={mode}
      analysis={analysis}
      analysisError={analysisError}
      analyzing={analyzing}
      rows={rows}
      elapsedMs={elapsedMs}
      destLabel={destLabel}
      warn={warn}
      councilUrl={councilUrl}
      council={council}
      consulting={consulting}
      copied={copied}
      saving={saving}
      savedPath={savedPath}
      saveError={saveError}
      checked={checked}
      onToggleCheck={toggleCheck}
      onSwitchMode={switchMode}
      onAnalyze={runAnalyze}
      onSave={runSave}
      onConsult={runConsult}
      onCopy={copyAnalysis}
      onClose={close}
    />
  );
}
