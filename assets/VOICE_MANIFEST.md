# English Piper Voice Asset Manifest

This is an optional English voice bank. The primary supplied story is Indonesian, so these English models are not a substitute for an Indonesian TTS voice set.

**Published release:** https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1

- ZIP size: 144,067,122 bytes
- GitHub asset SHA-256: ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd
- Direct file: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-english-voices-v1/realsifo-diary-english-piper-voices-v1.zip

## Pinned Piper models

| Model | Speakers | File |
|---|---:|---|
| en_US-libritts_r-medium | 904 | en_US-libritts_r-medium.onnx |
| en_GB-vctk-medium | 109 | en_GB-vctk-medium.onnx |

Pinned source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0

Model weight SHA-256:
- LibriTTS-R: 10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195
- VCTK: 4e9fc85ab9009385319fc6bae7f55577f8a2d7ee77fd9159a5500eb6531f41e6

## License and attribution

The Piper voice repository states the MIT license. Each model's MODEL_CARD identifies dataset provenance and dataset-specific attribution/license conditions. Preserve the ONNX model, matching JSON configuration, MODEL_CARD, and attribution file as a unit. In particular, retain the LibriTTS-R and VCTK dataset attribution/terms. Do not strip the cards from public release archives.

## Runtime status

The model pack is a build-time asset only. It is not yet wired to an in-game TTS player, lip-sync, speaker selection, or the main story's Indonesian dialogue. Do not claim offline speech works until the runtime and matching language models have been integrated and tested with the network disabled.
