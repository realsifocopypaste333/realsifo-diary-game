# IDOL PINGUIN — Main Game Preview 02
## The Impossible Upload · Complete Chapter 01 · Live Offline Piper TTS

Preview 02 launches from the **main game's start screen** and plays the complete English Chapter 01 in the existing 3D game runtime. It is not a separate prototype and does not replace the 24-chapter campaign.

## Run completely offline

1. Extract the Preview 02 ZIP.
2. Have Python 3 and a modern WebAssembly-capable browser installed.
3. Run `./run-game.sh` from the extracted folder. If executable permissions were not preserved, run `sh run-game.sh`.
4. The launcher starts a static server bound only to `127.0.0.1` and opens the browser.
5. Select **PREVIEW 02 · PLAY FULL CHAPTER 01**.

The loopback server only delivers files already included in the ZIP. It does not listen on the LAN, contact a remote API, fetch a model, use a CDN, or require an internet connection. Direct `file://` launch is not supported because browser fetch, ONNX Runtime WebAssembly, and the phonemizer need the local origin and the server's cross-origin-isolation headers. The package is offline after extraction; the browser server remains on the same computer.

## Complete Chapter 01

The playable story contains all four canonical scenes, the timestamp evidence gate, the group chat, the player's choice, and both complete endings:

- Scene 01 — Shila's home studio: 9 dialogue lines.
- Scene 02 — Private group chat: 8 dialogue lines.
- Shared route: 17 dialogue lines.
- Observation ending: 7 additional lines; 24 lines total.
- Supervisor ending: 6 additional lines; 23 lines total.

The player must record the visible service timestamp (00:20) and device clock (00:13) before continuing. The story explicitly treats these as observations, not proof of time travel, account compromise, or the video's origin. The original clip is never uploaded or shared by the game.

The chapter can be replayed to experience the alternate ending. Preview-only progress is isolated from the main campaign save.

## Real speech synthesis — no dialogue recordings

The browser package includes the pinned Piper VITS inference runtime and English voice assets:

- Existing English Piper ONNX models and matching JSON voice configurations.
- Piper phonemizer with eSpeak-NG WASM and its bundled language data.
- ONNX Runtime Web JavaScript and CPU WASM runtime.
- Five speaking-role controls: Shila, Realsifo, Silvia, Handoko, and Narrator.
- Per-role model and speaker selection, plus voice speed, volume, replay, and stop controls.

For each dialogue line, the browser passes the text to the local phonemizer and runs the selected local Piper ONNX model. It generates PCM in memory and plays that new waveform. There are no prerecorded dialogue WAV/OGG files, browser speech-synthesis fallback, cloud TTS, online fallback, runtime model downloads, or remote voice service. Generated PCM is transient and is not written to disk. The game reuses loaded models between lines and animates the active speaker's mouth from the generated waveform envelope.

The first line can take longer while the model and WASM engine initialize. All required model and runtime files are already inside the ZIP.

## Music and sound effects

- Background music is generated locally by the game's Web Audio synthesizer; no online soundtrack or NCS track is used.
- The package includes all 151 source-audited Kenney CC0 OGG sound effects, with the upstream manifest and license notices.
- Interface feedback uses the bundled local sound effects where a matching cue is available, with local synthesized tones as a fallback.

## Honest visual and production status

Preview 02 uses the main game's existing stylized procedural 3D character models and home-studio blockout. It is a complete playable chapter preview, not a claim that the final approved VRM cast, final wardrobe, fully produced cinematic backgrounds, final soundtrack, or all 24 campaign chapters are finished. The five local voice assignments are selectable preview voices, not final cast approvals. Lip movement follows a live waveform-amplitude envelope; it is not phoneme-perfect viseme lip-sync.

## Licenses and attribution

- Three.js: MIT; see `assets/vendor/THREE-LICENSE.txt`.
- Piper phonemizer WASM: `@diffusionstudio/piper-wasm` 1.0.0, MIT; see `assets/tts/source-notices/piper-phonemize/`.
- ONNX Runtime Web 1.31.1: MIT; see `assets/tts/source-notices/onnxruntime-web/`.
- Piper English models: original model cards, README files, and notices are under `assets/tts/source-notices/piper-voices/`. Any model or dataset-specific terms remain applicable.
- eSpeak-NG language data: see `assets/tts/TTS-SOURCE-NOTICES.md` and the bundled source notices.
- Kenney sound effects: CC0 1.0 Universal; upstream license and per-file manifest are under `assets/audio/source-notices/cc0-sfx/`.
- Original game source and story license notices are included separately.
- No NCS music is included and no NCS license is implied.

The build verifies the pinned voice archive and CC0 sound archive SHA-256 values before packaging. CI must run the real game in Firefox with external hosts blocked, verify both story endings, and confirm successful live Piper synthesis for all 47 dialogue presentations across the two playthroughs before a Preview 02 release is considered verified.
