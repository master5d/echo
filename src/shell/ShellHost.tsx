import React from "react";
import { useTranslation } from "react-i18next";
import { commands } from "@/bindings";
import { useSettings } from "../hooks/useSettings";
import { SECTIONS_CONFIG } from "../components/Sidebar";
import { SUITE_MODULES, type ModuleId } from "./modules";
import { RailShell } from "./RailShell";
import { HomeShell } from "./HomeShell";
import { DeckShell } from "./DeckShell";
import {
  CommandPalette,
  SHELL_SKIN_IDS,
  type PaletteActions,
  type ShellSkinId,
} from "./CommandPalette";
import { OPEN_COMMAND_PALETTE_EVENT } from "./paletteEvents";

export interface ShellComponentProps {
  modules: typeof SUITE_MODULES;
  activeModuleId: ModuleId;
  onSelectModule: (id: ModuleId) => void;
  renderWorkspace: (moduleId: ModuleId) => React.ReactNode;
  onOpenSettings: () => void;
  /** Lifted from HomeShell so palette navigation (`onOpenModule`,
   * dispatched from ShellHost) can open a module on Home even though the
   * palette lives above HomeShell's own local render tree. Rail/Deck ignore
   * these — they always render the active module full-bleed. */
  isModuleOpen: boolean;
  onOpenModule: (id: ModuleId) => void;
  onCloseModule: () => void;
}

/** skin -> shell component. Any skin id outside this map (or none) falls
 * back to RailShell — see `resolveShellComponent`'s tests. */
const SHELLS: Record<string, React.ComponentType<ShellComponentProps>> = {
  rail: RailShell,
  home: HomeShell,
  deck: DeckShell,
};

/** Pure skin -> shell resolver, exported so the fallback contract is unit
 * testable without rendering (this repo's vitest is Node-env only, no
 * jsdom/@testing-library/react — see shellHost.test.tsx). */
export function resolveShellComponent(
  skin: string | null | undefined,
): React.ComponentType<ShellComponentProps> {
  return SHELLS[skin ?? ""] ?? RailShell;
}

const ModulePlaceholder: React.FC<{ moduleId: ModuleId }> = ({ moduleId }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center gap-2 h-full text-secondary">
      <p className="font-display text-lg text-primary">
        {t(`shell.modules.${moduleId}`)}
      </p>
      <p className="text-sm">{t("shell.placeholder.comingSoon")}</p>
    </div>
  );
};

interface ShellHostProps {
  onOpenSettings: () => void;
  /** Settings renders as an overlay in App.tsx instead of
   * unmounting ShellHost, so ShellHost needs to know when it's open (to
   * close it before surfacing the palette / a navigation target) and how
   * to close it. */
  settingsOpen: boolean;
  onCloseSettings: () => void;
}

/**
 * Reads `shell_skin` from the settings store and renders the matching shell,
 * handing it the module registry + a `renderWorkspace` callback that mounts
 * each module's existing section components as a vertical stack (unchanged
 * section internals — this task only relocates their mounting point).
 */
export const ShellHost: React.FC<ShellHostProps> = ({
  onOpenSettings,
  settingsOpen,
  onCloseSettings,
}) => {
  const { settings, updateSetting } = useSettings();
  const [activeModuleId, setActiveModuleId] = React.useState<ModuleId>(
    SUITE_MODULES[0].id,
  );
  const [isPaletteOpen, setIsPaletteOpen] = React.useState(false);
  const [isModuleOpen, setIsModuleOpen] = React.useState(false);

  const onOpenModule = React.useCallback((id: ModuleId) => {
    setActiveModuleId(id);
    setIsModuleOpen(true);
  }, []);
  const onCloseModule = React.useCallback(() => setIsModuleOpen(false), []);

  const renderWorkspace = React.useCallback(
    (moduleId: ModuleId): React.ReactNode => {
      const mod = SUITE_MODULES.find((m) => m.id === moduleId);
      if (!mod || mod.sections.length === 0) {
        return <ModulePlaceholder moduleId={moduleId} />;
      }
      return (
        <div className="flex flex-col items-center gap-4 w-full">
          {mod.sections
            .filter((id) => SECTIONS_CONFIG[id].enabled(settings))
            .map((id) => {
              const Section = SECTIONS_CONFIG[id].component;
              return <Section key={id} />;
            })}
        </div>
      );
    },
    [settings],
  );

  const Shell = resolveShellComponent(settings?.shell_skin);

  // Global Ctrl+K / Cmd+K listener — the palette must open from any shell,
  // so it's wired once here rather than duplicated per-shell component.
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        // Settings is a sibling overlay rather than a swap that
        // unmounts ShellHost, so it can be covering the shell when Cmd+K
        // fires. Close it first so the palette (and whatever it navigates
        // to) is visible on the still-mounted shell underneath, instead of
        // opening hidden behind the overlay.
        if (settingsOpen) onCloseSettings();
        setIsPaletteOpen(true);
      }
    };
    const handleOpenEvent = () => {
      if (settingsOpen) onCloseSettings();
      setIsPaletteOpen(true);
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, handleOpenEvent);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, handleOpenEvent);
    };
  }, [settingsOpen, onCloseSettings]);

  const paletteActions: PaletteActions = React.useMemo(
    () => ({
      onSelectModule: (id: ModuleId) => {
        onCloseSettings();
        onOpenModule(id);
      },
      onStartDictation: () => {
        onCloseSettings();
        void commands.toggleDictation();
      },
      onOpenHistory: () => {
        onCloseSettings();
        onOpenModule("dictate");
      },
      onOpenSettings,
      onSwitchShell: (skin: ShellSkinId) => {
        void updateSetting("shell_skin", skin);
      },
    }),
    [onOpenSettings, onCloseSettings, onOpenModule, updateSetting],
  );

  return (
    <>
      <Shell
        modules={SUITE_MODULES}
        activeModuleId={activeModuleId}
        onSelectModule={setActiveModuleId}
        renderWorkspace={renderWorkspace}
        onOpenSettings={onOpenSettings}
        isModuleOpen={isModuleOpen}
        onOpenModule={onOpenModule}
        onCloseModule={onCloseModule}
      />
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        modules={SUITE_MODULES}
        skins={SHELL_SKIN_IDS}
        actions={paletteActions}
      />
    </>
  );
};
