# Security

## Reporting

Report a vulnerability through GitHub: the **Security** tab of this repository, then
**Report a vulnerability**. If that button is not available, open an issue that only asks for a
private contact and leave the details out.

## Known limitations

The interface runs in a webview and calls Rust commands. The content security policy blocks
scripts and network requests from outside the app. Some commands still trust the webview, so code
that gets into it could do more than it should:

- **External script path.** With the paste method "external script", Echo starts the program set
  in the settings and passes it the dictated text. The path is not checked.
- **Service addresses.** The post-processing and council URLs accept any host. Dictated text, and
  for post-processing the API key, go to that host.
- **API keys.** They are stored as plain text in the app data folder, which the webview can read.
- **Capture folder.** Notes and meeting files are written to any folder set in the settings.

Use API keys with a spending limit.

The Agent Bridge listens on `127.0.0.1` only and needs the bearer token from the app data folder.
Any program running under your user account can read that token.
