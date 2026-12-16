# English Piper Voice Asset Manifest

The playable chapter on `demo-sifo-diary-game` includes and uses a local English Piper neural voice. This file distinguishes the voice that is installed in the game from an optional additional voice pack.

## Voice installed in the playable demo

| Field | Value |
|---|---|
| Model | `en_US-libritts_r-medium` |
| Language | English (United States) |
| Speakers | 904 real speaker IDs |
| Runtime | `@realtimex/piper-tts-web 1.1.1` + `onnxruntime-web 1.22.0` |
| Model file | `game/assets/voices/en/en_US-libritts_r-medium.onnx` |
| Model size | 78,580,914 bytes |
| Model SHA-256 | `10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195` |
| Local runtime | `game/assets/piper-runtime/` |
| Runtime entry | `game/runtime/main.js` |

The ONNX model, matching JSON configuration, MODEL_CARD, attribution, Piper phonemizer WASM/data, ONNX Runtime Web WASM, and bundled browser runtime are committed in the demo branch. Dialogue is synthesized from text in the browser. The chapter exposes Play, Pause, Stop, Replay, automatic voice playback, and selectable speaker IDs.

At startup, the game stores the local model in the browser's Origin Private File System and performs a neural inference smoke test. The Start button is enabled only after five real VRM models load and Piper returns a valid audio blob. No recorded dialogue, microphone, browser speech synthesis, oscillator/beep, hosted voice API, or remote TTS fallback is used.

Pinned upstream model source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0

## Optional additional English voice pack

A separate release contains additional English voice data. It is not required to run the one-chapter demo.

**Published release:** https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1

- ZIP size: 144,067,122 bytes
- GitHub asset SHA-256: `ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd`
- Direct file: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-english-voices-v1/realsifo-diary-english-piper-voices-v1.zip

| Model | Speakers | Status |
|---|---:|---|
| `en_US-libritts_r-medium` | 904 | Included in the playable demo |
| `en_GB-vctk-medium` | 109 | Optional additional voice pack |

Pinned source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0

## License and attribution

The Piper voice repository states the MIT license. Each model's MODEL_CARD identifies dataset provenance and dataset-specific attribution/license conditions. Preserve the ONNX model, matching JSON configuration, MODEL_CARD, and attribution file as a unit. In particular, retain the LibriTTS-R and VCTK dataset attribution/terms.

## Language scope

The playable chapter uses the English adaptation of the story and the installed English Piper model. The Indonesian source story is preserved separately in `story/MAIN_STORY_IDOL_PINGUIN_ID.md`; an Indonesian Piper neural model is not currently included in this demo. The game does not claim Indonesian neural voice playback.
