/**
 * Pure shell-UX helpers — no Tauri/React
 * deps so they're plain-Node vitest-testable, matching this repo's pattern
 * for `pillLogic.ts` / `modules.ts`.
 */

/** The Cmd+K palette-trigger glyph, platform-aware: macOS shows the ⌘
 * modifier, everywhere else shows the literal "Ctrl+K". */
export function paletteKbdHint(isMac: boolean): string {
  return isMac ? "⌘K" : "Ctrl+K";
}

/** Section ids present in `allSectionIds` that appear in NONE of
 * `moduleSections` — i.e. the "system" settings sections reachable only via
 * the gear icon, not through any suite module. Order-preserving over
 * `allSectionIds`. */
export function systemSectionIds(
  allSectionIds: string[],
  moduleSections: string[][],
): string[] {
  const inAnyModule = new Set(moduleSections.flat());
  return allSectionIds.filter((id) => !inAnyModule.has(id));
}
