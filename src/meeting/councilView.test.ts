import { describe, it, expect } from "vitest";
import {
  councilSituation,
  applyCouncilEvent,
  emptyCouncil,
  isLocalCouncil,
} from "./councilView";
import type { MeetingAnalysis, CouncilFrame } from "@/bindings";

const soap: MeetingAnalysis = {
  kind: "soap",
  subjective: "s",
  objective: "o",
  assessment: "a",
  plan: "p",
};
const brief: MeetingAnalysis = {
  kind: "brief",
  summary: "x",
  key_points: [],
  action_items: [],
  open_questions: [],
};

describe("councilSituation", () => {
  it("returns SOAP text for a soap analysis", () => {
    const s = councilSituation(soap);
    expect(s).toContain("SUBJECTIVE");
    expect(s).toContain("s");
  });
  it("returns null for a brief or no analysis", () => {
    expect(councilSituation(brief)).toBeNull();
    expect(councilSituation(null)).toBeNull();
  });
});

describe("applyCouncilEvent", () => {
  it("accumulates opinions in order, sets synthesis, and marks done", () => {
    const op: CouncilFrame = {
      kind: "opinion",
      opinion: {
        specialist_id: "cbt",
        name: "CBT",
        paradigm: "Cog",
        text: "t1",
      },
    };
    const op2: CouncilFrame = {
      kind: "opinion",
      opinion: {
        specialist_id: "gestalt",
        name: "Gestalt",
        paradigm: "G",
        text: "t2",
      },
    };
    const syn: CouncilFrame = {
      kind: "synthesis",
      synthesis: { text: "S", convergences: ["c"], divergences: ["d"] },
    };
    let st = emptyCouncil;
    st = applyCouncilEvent(st, op);
    st = applyCouncilEvent(st, op2);
    st = applyCouncilEvent(st, syn);
    st = applyCouncilEvent(st, { kind: "done" });
    expect(st.opinions.map((o) => o.specialist_id)).toEqual(["cbt", "gestalt"]);
    expect(st.synthesis?.text).toBe("S");
    expect(st.done).toBe(true);
    expect(st.error).toBeNull();
  });
  it("captures an error frame", () => {
    const st = applyCouncilEvent(emptyCouncil, {
      kind: "error",
      detail: "down",
    });
    expect(st.error).toBe("down");
    expect(st.done).toBe(true);
  });
});

describe("isLocalCouncil", () => {
  it("true for loopback, false for cloud", () => {
    expect(isLocalCouncil("http://127.0.0.1:8000")).toBe(true);
    expect(isLocalCouncil("http://localhost:8000")).toBe(true);
    expect(isLocalCouncil("https://council.example.com")).toBe(false);
  });
});
