import type { LucideIcon } from "lucide-react";
import {
  Mic,
  MessageCircle,
  Music2,
  Languages,
  UserRound,
  Wand2,
} from "lucide-react";
import type { SidebarSection } from "../components/Sidebar";

/** A section id from `Sidebar.SECTIONS_CONFIG` (the single source of truth for
 * mountable settings/workspace content). */
export type SectionId = SidebarSection;

export type ModuleId =
  | "dictate"
  | "assistant"
  | "vocal"
  | "language"
  | "clone"
  | "studio";

export interface ModuleDef {
  id: ModuleId;
  titleKey: string;
  icon: LucideIcon;
  sections: SectionId[];
}

/**
 * The Audio Suite's 6 modules — the single place the suite is enumerated.
 * Every existing `SidebarSection` id belongs to exactly one
 * module's `sections` array, OR to `SYSTEM_SECTIONS` below; `modules.test.ts`
 * asserts that union is lossless and duplicate-free against
 * `Sidebar.SECTIONS_CONFIG`.
 *
 * `clone` and `studio` have no existing sections yet (voice-clone GUI and the
 * Studio placeholder are future work) — their workspace renders
 * a "coming soon" placeholder until that lands.
 */
export const SUITE_MODULES: ModuleDef[] = [
  {
    id: "dictate",
    titleKey: "shell.modules.dictate",
    icon: Mic,
    sections: ["general", "audio", "models", "history", "transcribe"],
  },
  {
    id: "assistant",
    titleKey: "shell.modules.assistant",
    icon: MessageCircle,
    sections: ["assistant", "tts"],
  },
  {
    id: "vocal",
    titleKey: "shell.modules.vocal",
    icon: Music2,
    sections: [
      "menVoice",
      "womenVoice",
      "voiceTraining",
      "handpan",
      "karaoke",
      "prompter",
    ],
  },
  {
    id: "language",
    titleKey: "shell.modules.language",
    icon: Languages,
    sections: [
      "practice",
      "linguaTutor",
      "tutor",
      "coach",
      "dictionTraining",
      "onlineTraining",
      "oratoryTraining",
      "speechImprov",
      "toastTraining",
      "readingTraining",
      "rhetoricTraining",
      "cameraTraining",
    ],
  },
  {
    id: "clone",
    titleKey: "shell.modules.clone",
    icon: UserRound,
    sections: [],
  },
  {
    id: "studio",
    titleKey: "shell.modules.studio",
    icon: Wand2,
    sections: [],
  },
];

/** System/settings sections — not owned by any suite module. This is a curated
 * doc/test constant: `modules.test.ts` asserts it equals the complement of the
 * module sections (guarding that every section is categorized). The LIVE gear
 * filter is computed in `App.tsx` via `systemSectionIds(...)`, so editing this
 * list alone does NOT change the gear — the test will flag any divergence. */
export const SYSTEM_SECTIONS: SectionId[] = [
  "advanced",
  "debug",
  "about",
  "postprocessing",
];
