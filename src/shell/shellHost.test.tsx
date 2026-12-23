import { describe, it, expect } from "vitest";
import { resolveShellComponent } from "./ShellHost";
import { RailShell } from "./RailShell";
import { HomeShell } from "./HomeShell";
import { DeckShell } from "./DeckShell";

// This repo's vitest runs in a plain Node environment (no jsdom /
// @testing-library/react — see vitest.config.ts), so these assert against
// the exact resolver ShellHost uses to pick a shell component, rather than
// rendering to a DOM. That resolver *is* the fallback contract: ShellHost
// renders whatever this function returns.
describe("ShellHost skin resolution", () => {
  it("renders RailShell when shell_skin is 'rail'", () => {
    expect(resolveShellComponent("rail")).toBe(RailShell);
  });

  it("renders HomeShell when shell_skin is 'home'", () => {
    expect(resolveShellComponent("home")).toBe(HomeShell);
  });

  it("renders DeckShell when shell_skin is 'deck'", () => {
    expect(resolveShellComponent("deck")).toBe(DeckShell);
  });

  it("falls back to RailShell for any unknown skin", () => {
    expect(resolveShellComponent("some-future-skin")).toBe(RailShell);
    expect(resolveShellComponent(null)).toBe(RailShell);
    expect(resolveShellComponent(undefined)).toBe(RailShell);
  });
});
