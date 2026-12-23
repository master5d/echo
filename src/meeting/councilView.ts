//! Pure helpers for the C5b "Consult council" pane. No React, no Tauri runtime imports.
import type {
  MeetingAnalysis,
  CouncilFrame,
  CouncilOpinion,
  CouncilSynthesis,
} from "@/bindings";
import { toCopyText } from "./analysisView";

/** The text sent to the council: the SOAP note when present, else null (→ server uses transcript). */
export function councilSituation(
  analysis: MeetingAnalysis | null,
): string | null {
  return analysis && analysis.kind === "soap" ? toCopyText(analysis) : null;
}

export interface CouncilState {
  opinions: CouncilOpinion[];
  synthesis: CouncilSynthesis | null;
  error: string | null;
  done: boolean;
}

export const emptyCouncil: CouncilState = {
  opinions: [],
  synthesis: null,
  error: null,
  done: false,
};

/** Fold one council stream frame into the accumulating state. */
export function applyCouncilEvent(
  state: CouncilState,
  frame: CouncilFrame,
): CouncilState {
  switch (frame.kind) {
    case "opinion":
      return { ...state, opinions: [...state.opinions, frame.opinion] };
    case "synthesis":
      return { ...state, synthesis: frame.synthesis };
    case "done":
      return { ...state, done: true };
    case "error":
      return { ...state, error: frame.detail, done: true };
  }
}

/** True when the council URL targets the local machine (PHI should stay local). */
export function isLocalCouncil(url: string): boolean {
  return /\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/.test(url.toLowerCase());
}
