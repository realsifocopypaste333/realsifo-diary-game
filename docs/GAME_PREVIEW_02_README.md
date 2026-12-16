# IDOL PINGUIN — Main Game Preview 02 (Live Offline Piper TTS)

This is a self-contained, single-scene build of the **main game runtime**: Scene 01 — The Impossible Upload. It is not the complete 24-chapter campaign.

## Run it without internet

1. Extract the ZIP.
2. Make sure Python 3 and Firefox (or another modern WebAssembly-capable browser) are installed.
3. Run `./run-game.sh` from the extracted folder. If executable permissions were not preserved, run `sh run-game.sh`.
4. The launcher starts a small static server bound to `127.0.0.1` only and opens the game in your browser.
5. Choose **PREVIEW 02 · PLAY SCENE 01**.

The loopback server is a local file-delivery mechanism, not an internet service. It does not listen on the LAN and does not call a remote API. **Do not open index.html directly with file://**: browsers block the fetch/WASM model-loading path that Piper and ONNX Runtime require.

## Real TTS — generated live from dialogue text

The browser package includes the actual Piper VITS inference runtime and English voice models:
- English Piper ONNX voice models and their matching JSON configurations from the existing repository voice release.
- Piper phonemizer with eSpeak-ng WASM and its language data.
- ONNX Runtime Web JavaScript and WASM CPU runtime.
- A selector for each speaking role's model and speaker, plus speech speed and volume.
- A **VOICE** replay control and a stop control.

When a character speaks, the game sends that line's text to the local eSpeak phonemizer and Piper ONNX model, generates fresh PCM in the browser, and plays it. The line is not fetched from a WAV/OGG recording. No dialogue recordings, per-line audio files, cloud TTS, online fallback, CDN, analytics, account, or runtime model download are used. Generated PCM is transient in-memory audio for playback and amplitude-driven mouth movement; it is not written to disk or saved as a voice file.

The included voice models and phonemizer make the first synthesis slower while the model is loaded into memory. Models are loaded lazily and reused for subsequent lines. Different models and speaker IDs can be assigned to Shila and Narrator in Game Settings.

## Additional offline content

- Local Three.js renderer and the actual 3D main-game runtime.
- One original English story scene with nine dialogue lines and the timestamp-evidence progression gate.
- 151 Kenney CC0 OGG interface/game sound effects with the original source manifest and license notices.
- Procedural background music generated locally with Web Audio.
- An asset manifest and SHA-256 for every packaged file.

## Honest production status

This preview uses the project's existing procedural Shila character and a stylized home-studio blockout. Its voice choices are editable preview assignments, not an approved final voice cast. Lip movement follows a live waveform-amplitude envelope; it is not yet phoneme-perfect viseme lip-sync. Final approved VRM casting, wardrobe, fully produced cinematic backgrounds, recorded soundtrack and the remaining 23 chapters are not claimed as complete.

## Licenses and attribution

- Three.js: MIT; see assets/vendor/THREE-LICENSE.txt.
- Piper phonemizer WASM: @diffusionstudio/piper-wasm 1.0.0, MIT; see assets/tts/source-notices/piper-phonemize/.
- ONNX Runtime Web 1.31.1: MIT; see assets/tts/source-notices/onnxruntime-web/.
- Piper English models: see their original model cards and notices in assets/tts/source-notices/piper-voices/. Dataset conditions remain applicable.
- eSpeak-ng language data: see the source and license notes in assets/tts/TTS-SOURCE-NOTICES.md and assets/tts/source-notices/.
- Kenney interface sound effects: CC0 1.0; original license and per-file source manifest are under assets/audio/source-notices/cc0-sfx/.
- Original game source and story notices are included in the package.
- No NCS music is included, and no NCS license is implied.

The build verifies the pinned Piper model archive SHA-256 and the existing Kenney CC0 archive SHA-256 before packaging. CI also runs Firefox with external hosts blocked and verifies fresh inference for all nine lines.
