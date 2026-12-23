import { describe, it, expect, vi } from "vitest";
import {
  paletteCommands,
  filterPaletteCommands,
  SHELL_SKIN_IDS,
  type PaletteActions,
} from "./CommandPalette";
import { SUITE_MODULES } from "./modules";

// This repo's vitest runs in a plain Node environment (no jsdom /
// @testing-library/react — see vitest.config.ts and shellHost.test.tsx), so
// these tests exercise the pure `paletteCommands`/`filterPaletteCommands`
// reducers directly rather than rendering <CommandPalette /> to a DOM.

function makeActions(): PaletteActions {
  return {
    onSelectModule: vi.fn(),
    onSwitchShell: vi.fn(),
    onStartDictation: vi.fn(),
    onOpenHistory: vi.fn(),
    onOpenSettings: vi.fn(),
  };
}

describe("paletteCommands", () => {
  it("returns 6 module commands + 3 shell commands + 3 fixed actions = 12", () => {
    const commands = paletteCommands(
      SUITE_MODULES,
      SHELL_SKIN_IDS,
      makeActions(),
    );
    expect(commands).toHaveLength(12);
  });

  it("has one go-to-module command per SUITE_MODULES entry, with a matching action shape", () => {
    const commands = paletteCommands(
      SUITE_MODULES,
      SHELL_SKIN_IDS,
      makeActions(),
    );
    for (const mod of SUITE_MODULES) {
      const cmd = commands.find(
        (c) => c.action.type === "select-module" && c.action.payload === mod.id,
      );
      expect(cmd, `missing select-module command for ${mod.id}`).toBeTruthy();
    }
    const moduleCommands = commands.filter(
      (c) => c.action.type === "select-module",
    );
    expect(moduleCommands).toHaveLength(6);
  });

  it("has one switch-shell command per skin, with a matching action shape", () => {
    const commands = paletteCommands(
      SUITE_MODULES,
      SHELL_SKIN_IDS,
      makeActions(),
    );
    for (const skin of SHELL_SKIN_IDS) {
      const cmd = commands.find(
        (c) => c.action.type === "switch-shell" && c.action.payload === skin,
      );
      expect(cmd, `missing switch-shell command for ${skin}`).toBeTruthy();
    }
    const shellCommands = commands.filter(
      (c) => c.action.type === "switch-shell",
    );
    expect(shellCommands).toHaveLength(3);
  });

  it("has exactly one start-dictation, one open-history, and one open-settings command", () => {
    const commands = paletteCommands(
      SUITE_MODULES,
      SHELL_SKIN_IDS,
      makeActions(),
    );
    expect(
      commands.filter((c) => c.action.type === "start-dictation"),
    ).toHaveLength(1);
    expect(
      commands.filter((c) => c.action.type === "open-history"),
    ).toHaveLength(1);
    expect(
      commands.filter((c) => c.action.type === "open-settings"),
    ).toHaveLength(1);
  });

  it("dispatches to the right callback when a command is run", () => {
    const actions = makeActions();
    const commands = paletteCommands(SUITE_MODULES, SHELL_SKIN_IDS, actions);

    commands
      .find(
        (c) =>
          c.action.type === "select-module" && c.action.payload === "vocal",
      )!
      .run();
    expect(actions.onSelectModule).toHaveBeenCalledWith("vocal");

    commands
      .find(
        (c) => c.action.type === "switch-shell" && c.action.payload === "deck",
      )!
      .run();
    expect(actions.onSwitchShell).toHaveBeenCalledWith("deck");

    commands.find((c) => c.action.type === "start-dictation")!.run();
    expect(actions.onStartDictation).toHaveBeenCalledTimes(1);

    commands.find((c) => c.action.type === "open-history")!.run();
    expect(actions.onOpenHistory).toHaveBeenCalledTimes(1);

    commands.find((c) => c.action.type === "open-settings")!.run();
    expect(actions.onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("every command carries a titleKey and at least one keyword", () => {
    const commands = paletteCommands(
      SUITE_MODULES,
      SHELL_SKIN_IDS,
      makeActions(),
    );
    for (const cmd of commands) {
      expect(cmd.titleKey, `${cmd.id} missing titleKey`).toBeTruthy();
      expect(cmd.keywords.length, `${cmd.id} has no keywords`).toBeGreaterThan(
        0,
      );
    }
  });
});

describe("filterPaletteCommands", () => {
  const commands = paletteCommands(
    SUITE_MODULES,
    SHELL_SKIN_IDS,
    makeActions(),
  );

  it("returns all commands for an empty/whitespace query", () => {
    expect(filterPaletteCommands(commands, "")).toHaveLength(commands.length);
    expect(filterPaletteCommands(commands, "   ")).toHaveLength(
      commands.length,
    );
  });

  it("matches an English substring case-insensitively", () => {
    const result = filterPaletteCommands(commands, "DICTATE");
    expect(
      result.some(
        (c) =>
          c.action.type === "select-module" && c.action.payload === "dictate",
      ),
    ).toBe(true);
  });

  it("matches a Russian substring", () => {
    const result = filterPaletteCommands(commands, "вокал");
    expect(
      result.some(
        (c) =>
          c.action.type === "select-module" && c.action.payload === "vocal",
      ),
    ).toBe(true);
  });

  it("matches the switch-shell commands by skin id in either language", () => {
    expect(
      filterPaletteCommands(commands, "rail").some(
        (c) => c.action.type === "switch-shell" && c.action.payload === "rail",
      ),
    ).toBe(true);
    expect(
      filterPaletteCommands(commands, "палуба").some(
        (c) => c.action.type === "switch-shell" && c.action.payload === "deck",
      ),
    ).toBe(true);
  });

  it("returns an empty array when nothing matches", () => {
    expect(filterPaletteCommands(commands, "zzzzz-no-match-zzzzz")).toEqual([]);
  });
});
