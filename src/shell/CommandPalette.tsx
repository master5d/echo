import React from "react";
import { useTranslation } from "react-i18next";
import { Search } from "lucide-react";
import type { ModuleDef, ModuleId } from "./modules";

/** The 3 suite shells — kept local to the palette so the pure
 * reducer below doesn't need to import ShellHost (which imports this file's
 * component half, would-be circular). */
export const SHELL_SKIN_IDS = ["rail", "home", "deck"] as const;
export type ShellSkinId = (typeof SHELL_SKIN_IDS)[number];

export type PaletteActionType =
  | "select-module"
  | "switch-shell"
  | "start-dictation"
  | "open-history"
  | "open-settings";

/** Plain-data description of what a command does — asserted directly in
 * tests without needing to invoke `run` (which closes over the live
 * callbacks). */
export interface PaletteActionShape {
  type: PaletteActionType;
  payload?: string;
}

export interface PaletteCommand {
  id: string;
  titleKey: string;
  titleParams?: Record<string, string>;
  /** Lowercase RU+EN search terms, independent of the active i18n language —
   * lets the filter match "диктовка" and "dictate" regardless of which
   * locale is currently rendering `titleKey`. */
  keywords: string[];
  action: PaletteActionShape;
  run: () => void;
}

export interface PaletteActions {
  onSelectModule: (id: ModuleId) => void;
  onSwitchShell: (skin: ShellSkinId) => void;
  onStartDictation: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
}

const MODULE_KEYWORDS: Record<ModuleId, string[]> = {
  dictate: ["dictate", "dictation", "type", "диктовка", "диктант", "печать"],
  assistant: ["assistant", "chat", "ассистент", "чат"],
  vocal: ["vocal", "voice", "sing", "вокал", "голос", "пение"],
  language: ["language", "accent", "pronunciation", "языки", "язык", "акцент"],
  clone: ["clone", "voice clone", "клон", "клон голоса"],
  studio: ["studio", "sound", "song", "студия", "звук"],
};

const SHELL_SKIN_KEYWORDS: Record<ShellSkinId, string[]> = {
  rail: ["rail", "sidebar", "стойка", "рейл"],
  home: ["home", "dashboard", "дом", "домой", "студия"],
  deck: ["deck", "cards", "палуба", "колода"],
};

/**
 * Pure command-list builder — no DOM, no i18n runtime dependency. Returns
 * every command the palette can show: go-to-module x N modules,
 * switch-shell x N skins, plus the fixed "start dictation" / "history" /
 * "settings" actions. Each command carries both a `run()` closure (for the
 * live UI) and a plain-data `action` shape (for tests to assert dispatch
 * without executing side effects).
 */
export function paletteCommands(
  modules: ModuleDef[],
  skins: readonly ShellSkinId[],
  actions: PaletteActions,
): PaletteCommand[] {
  const moduleCommands: PaletteCommand[] = modules.map((mod) => ({
    id: `select-module:${mod.id}`,
    titleKey: "shell.palette.goToModule",
    titleParams: { module: mod.titleKey },
    keywords: [mod.id, ...MODULE_KEYWORDS[mod.id]],
    action: { type: "select-module", payload: mod.id },
    run: () => actions.onSelectModule(mod.id),
  }));

  const shellCommands: PaletteCommand[] = skins.map((skin) => ({
    id: `switch-shell:${skin}`,
    titleKey: "shell.palette.switchShell",
    titleParams: { shell: `settings.advanced.shellSkin.options.${skin}` },
    keywords: [skin, ...SHELL_SKIN_KEYWORDS[skin]],
    action: { type: "switch-shell", payload: skin },
    run: () => actions.onSwitchShell(skin),
  }));

  const staticCommands: PaletteCommand[] = [
    {
      id: "start-dictation",
      titleKey: "shell.palette.startDictation",
      keywords: ["start dictation", "dictate", "начать диктовку", "диктовка"],
      action: { type: "start-dictation" },
      run: () => actions.onStartDictation(),
    },
    {
      id: "open-history",
      titleKey: "shell.palette.history",
      keywords: ["history", "recent", "история", "недавние"],
      action: { type: "open-history" },
      run: () => actions.onOpenHistory(),
    },
    {
      id: "open-settings",
      titleKey: "shell.palette.settings",
      keywords: ["settings", "preferences", "настройки"],
      action: { type: "open-settings" },
      run: () => actions.onOpenSettings(),
    },
  ];

  return [...moduleCommands, ...shellCommands, ...staticCommands];
}

/** Pure, case-insensitive RU/EN substring filter over `keywords` + `id`. */
export function filterPaletteCommands(
  commands: PaletteCommand[],
  query: string,
): PaletteCommand[] {
  const q = query.trim().toLowerCase();
  if (!q) return commands;
  return commands.filter(
    (cmd) =>
      cmd.id.toLowerCase().includes(q) ||
      cmd.keywords.some((kw) => kw.toLowerCase().includes(q)),
  );
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  modules: ModuleDef[];
  skins?: readonly ShellSkinId[];
  actions: PaletteActions;
}

/**
 * The global Cmd+K / Ctrl+K palette. Mounted once by ShellHost (not
 * per-shell) so it's reachable from every skin. Visibility + the Ctrl/Cmd+K
 * listener are owned by ShellHost via `isOpen`/`onClose`; this component
 * owns the query/highlight interaction state.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  modules,
  skins = SHELL_SKIN_IDS,
  actions,
}) => {
  const { t } = useTranslation();
  const [query, setQuery] = React.useState("");
  const [highlight, setHighlight] = React.useState(0);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const commands = React.useMemo(
    () => paletteCommands(modules, skins, actions),
    [modules, skins, actions],
  );
  const filtered = React.useMemo(
    () => filterPaletteCommands(commands, query),
    [commands, query],
  );

  React.useEffect(() => {
    if (isOpen) {
      setQuery("");
      setHighlight(0);
      // Focus after the palette mounts into the DOM.
      const id = window.setTimeout(() => inputRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [isOpen]);

  React.useEffect(() => {
    setHighlight(0);
  }, [query]);

  if (!isOpen) return null;

  const runHighlighted = () => {
    const cmd = filtered[highlight];
    if (cmd) {
      cmd.run();
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => (filtered.length ? (h + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) =>
        filtered.length ? (h - 1 + filtered.length) % filtered.length : 0,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      runHighlighted();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] bg-ground/70"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("shell.palette.placeholder")}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-lg mx-4 bg-surface border border-edge rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-edge">
          <Search width={16} height={16} className="text-secondary shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("shell.palette.placeholder")}
            className="flex-1 bg-transparent outline-none text-sm text-primary placeholder:text-secondary"
          />
          <span className="font-data text-[10px] text-secondary border border-edge rounded px-1.5 py-0.5">
            {t("shell.palette.escHint")}
          </span>
        </div>
        <ul className="max-h-80 overflow-y-auto py-1.5" role="listbox">
          {filtered.length === 0 && (
            <li className="px-4 py-3 text-sm text-secondary">
              {t("shell.palette.empty")}
            </li>
          )}
          {filtered.map((cmd, i) => (
            <li key={cmd.id} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                onMouseEnter={() => setHighlight(i)}
                onClick={() => {
                  cmd.run();
                  onClose();
                }}
                className={`w-full text-start px-4 py-2.5 text-sm transition-colors ${
                  i === highlight
                    ? "bg-accent/10 text-accent"
                    : "text-primary hover:bg-accent/5"
                }`}
              >
                {t(
                  cmd.titleKey,
                  cmd.titleParams
                    ? Object.fromEntries(
                        Object.entries(cmd.titleParams).map(([k, v]) => [
                          k,
                          t(v),
                        ]),
                      )
                    : undefined,
                )}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
