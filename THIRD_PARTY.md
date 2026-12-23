# Third-party notices

Echo is published under the MIT License (see [LICENSE](LICENSE)). This file lists the third-party
work that is part of this repository, and the main components a build pulls in.

## Work included in this repository

| Component | Where | License |
| --- | --- | --- |
| [Handy](https://github.com/cjpais/Handy) by CJ Pais | the base of the application; many files, some of them unchanged | MIT, text in [NOTICE](NOTICE) |
| [Supertonic](https://github.com/supertone-inc/supertonic) by Supertone Inc. | `src-tauri/crates/echo-voice-supertonic` (port of the reference code) | MIT, below |
| [PitchDetect](https://github.com/cwilso/PitchDetect) by Chris Wilson | `src/components/settings/karaoke/pitchDetect.ts` (adapted) | MIT, below |
| [Silero VAD](https://github.com/snakers4/silero-vad) | `src-tauri/resources/models/silero_vad_v4.onnx` | MIT, below |
| [GigaAM](https://github.com/salute-developers/GigaAM) | `src-tauri/resources/models/gigaam_vocab.txt` | MIT, below |
| [Tauri](https://github.com/tauri-apps/tauri) | `src-tauri/nsis/installer.nsi` (modified installer template) | MIT or Apache-2.0; MIT text below |
| [eSpeak NG](https://github.com/espeak-ng/espeak-ng) 1.52.0 | `src-tauri/resources/tts/espeak-ng` (Windows binaries and data) | GPL-3.0-or-later |

The Lingua Tutor (LINGVÆTICA) was contributed by an independent author, not written by the maintainer.
This covers the method, the persona text (`src-tauri/src/commands/lingua.rs`) and the questionnaire
(`src/lingua/profile.ts`). The maintainer adapted them to the languages in the app. They are published
under the MIT License with the author's permission. The author's name is available from the maintainer
on request.

The start and stop sounds (`marimba_*.wav` and `pop_*.wav` in `src-tauri/resources`) are not
third-party work: `scripts/make-sounds.mjs` computes them from formulas, without samples.

eSpeak NG is a separate program that Echo starts as a subprocess. Its full license text, notices and
source links are in `src-tauri/resources/tts/espeak-ng/` (`COPYING`, `THIRD-PARTY-LICENSES.txt`).

## Git dependencies

`src-tauri/Cargo.lock` pins these to exact commits. All repositories are public.

| Crate | Repository | Based on | License |
| --- | --- | --- | --- |
| transcribe-rs | [master5d/transcribe-rs](https://github.com/master5d/transcribe-rs), branch `word-timestamps` | [cjpais/transcribe-rs](https://github.com/cjpais/transcribe-rs) | MIT, Copyright (c) 2025 Ilya Stupakov |
| speakrs | [master5d/speakrs](https://github.com/master5d/speakrs), branch `progress` | [avencera/speakrs](https://github.com/avencera/speakrs) | Apache-2.0 |
| rodio | [master5d/rodio](https://github.com/master5d/rodio) | [RustAudio/rodio](https://github.com/RustAudio/rodio) | MIT or Apache-2.0 |
| vad-rs | [master5d/vad-rs](https://github.com/master5d/vad-rs) | [cjpais/vad-rs](https://github.com/cjpais/vad-rs) | MIT (declared in its manifest) |
| rdev | [rustdesk-org/rdev](https://github.com/rustdesk-org/rdev) | | MIT |
| tauri-nspanel (macOS) | [ahkohd/tauri-nspanel](https://github.com/ahkohd/tauri-nspanel) | | MIT or Apache-2.0 |

## Other dependencies

All other crates and npm packages are listed in `src-tauri/Cargo.lock` and `bun.lock`, each under
its own license. Points to know before you distribute a build:

- The default `diarization` feature links Intel MKL, which has its own redistribution terms.
  Build with `--no-default-features` to leave it out.
- Some crates, for example symphonia, cssparser and selectors, are under MPL-2.0.

## Models

Apart from the two small files listed above, no model weights are in this repository. The app
downloads a model when you ask for it. The MIT License of Echo does not cover the models.

| Models | License |
| --- | --- |
| Whisper (small, medium, turbo, large), Moonshine Base, GigaAM v3, Piper voices | MIT |
| Breeze ASR, SenseVoice, Cohere | Apache-2.0 |
| Parakeet V2 and V3, Canary 180M Flash (NVIDIA) | CC-BY-4.0 |
| Supertonic 3 (Supertone Inc.) | OpenRAIL-M, with limits on use |
| Speaker diarization: [avencera/speakrs-models](https://huggingface.co/avencera/speakrs-models), derived from pyannote | CC-BY-4.0 |

The source of each model is in `src-tauri/resources/models.json` (`upstream_repo`).

## Supertonic license text

```
MIT License

Copyright (c) 2025 Supertone Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## PitchDetect license text

```
The MIT License (MIT)

Copyright (c) 2014 Chris Wilson

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Silero VAD license text

```
MIT License

Copyright (c) 2020-present Silero Team

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## GigaAM license text

```
MIT License

Copyright (c) 2026 Giga

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Tauri license text

```
MIT License

Copyright (c) 2017 - Present Tauri Apps Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
