import React from "react";
import { useTranslation } from "react-i18next";
import { Cog } from "lucide-react";
import EchoHand from "../components/icons/EchoHand";
import type { ShellComponentProps } from "./ShellHost";
import { AudioStatusBar } from "./AudioStatusBar";

/**
 * "Стойка" (Rail) — the default/simplest suite skin: a narrow left rail of
 * module icons+labels, the active module fills the rest of the window, and a
 * global audio status bar is pinned along the bottom.
 */
export const RailShell: React.FC<ShellComponentProps> = ({
  modules,
  activeModuleId,
  onSelectModule,
  renderWorkspace,
  onOpenSettings,
}) => {
  const { t } = useTranslation();
  const activeModule =
    modules.find((m) => m.id === activeModuleId) ?? modules[0];

  return (
    <div
      data-testid="rail-shell"
      className="h-full w-full flex flex-col bg-ground text-primary"
    >
      <div className="flex-1 flex min-h-0">
        <nav
          aria-label={t("shell.rail.navLabel")}
          className="w-[86px] shrink-0 flex flex-col items-center gap-1 py-4 bg-surface border-e border-edge"
        >
          <EchoHand width={24} height={24} className="mb-3 text-accent" />
          {modules.map((mod) => {
            const Icon = mod.icon;
            const isActive = mod.id === activeModuleId;
            return (
              <button
                key={mod.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectModule(mod.id)}
                className={`relative flex flex-col items-center justify-center gap-1 w-[68px] h-[58px] rounded-xl transition-[transform,background-color,color] duration-300 ${
                  isActive
                    ? "text-accent bg-accent/10"
                    : // inactive: dim text, accent tint only on hover — split
                      // across lines, the two states are mutually exclusive
                      "text-secondary hover:text-primary hover:scale-[1.05] " +
                      "hover:bg-accent/5"
                }`}
              >
                {isActive && (
                  <span className="absolute left-[-9px] top-[15px] bottom-[15px] w-[3px] rounded-full bg-accent" />
                )}
                <Icon width={18} height={18} />
                <span className="text-[9px] tracking-wide">
                  {t(mod.titleKey)}
                </span>
              </button>
            );
          })}
          <div className="mt-auto pt-2">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t("shell.rail.settings")}
              className={
                "flex items-center justify-center w-9 h-9 rounded-lg text-secondary hover:text-primary " +
                "hover:bg-accent/5 transition-colors"
              }
            >
              <Cog width={18} height={18} />
            </button>
          </div>
        </nav>

        <div className="flex-1 min-w-0 flex flex-col overflow-y-auto custom-scrollbar">
          <div className="px-6 py-5 border-b border-edge">
            <h1 className="font-display text-xl text-primary">
              {t(activeModule.titleKey)}
            </h1>
          </div>
          <div className="flex-1 p-6">{renderWorkspace(activeModuleId)}</div>
        </div>
      </div>

      <AudioStatusBar />
    </div>
  );
};
