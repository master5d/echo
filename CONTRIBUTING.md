# Contributing

Issues and pull requests are welcome. For a large change, open an issue first.

1. Set up the project as described in [BUILD.md](BUILD.md).
2. Keep a change to one topic and add a test when behaviour changes.
3. Run the checks listed in the "Tests" section of [README.md](README.md).

Things to know:

- User-visible text goes through i18next. A new key must exist in every
  `src/i18n/locales/*/translation.json`; `bun run check:translations` verifies it.
- `src/bindings.ts` is generated from the Rust commands by a debug run of the app. Do not edit it.
- Use the semantic colour tokens from `src/App.css`, not raw colours.
- A new model in `src-tauri/resources/models.json` needs a public download URL, a SHA-256 and a licence.
- Some code comments are in Russian. New comments in English are preferred.
- Do not commit keys, personal recordings or machine-specific paths.

This repository is exported from a private working copy. Accepted changes are applied there and
come back with the next export, so your pull request may be closed with a reference to the commit
that contains it instead of being merged.

By contributing you agree that your work is published under the [MIT License](LICENSE).
