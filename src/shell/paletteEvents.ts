/** Custom window event a shell can dispatch to ask ShellHost to open the
 * global command palette from a click (e.g. HomeShell's palette-trigger row)
 * without adding a bespoke prop to `ShellComponentProps` — the palette is
 * mounted once in ShellHost, outside any single shell's props contract. */
export const OPEN_COMMAND_PALETTE_EVENT = "echo:open-command-palette";
