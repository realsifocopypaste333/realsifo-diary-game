# Permanent Demo Rules — Babylon.js, Real VRM and Direct Piper TTS

These are hard review gates for the demo-sifo-diary-game branch. The monitor must fail closed. A demo that fails any rule is not accepted as complete.

## 1. One canvas engine: Babylon.js only
- Use Node.js 22+ and npm for deterministic browser dependencies/build.
- Babylon.js 5.19.0 is pinned because babylon-vrm-loader 2.0.0 supports the Babylon 5.19 line.
- BABYLON.Engine owns the only game canvas and render loop.
- Three.js is forbidden in dependencies, package lock, source, HTML, build output, assets, runtime fallbacks and tests.
- No conditional switch between Babylon and another engine. If Babylon cannot initialize, fail visibly and disable starting the game.

## 2. Real imported VRM avatars only
- Every named humanoid and the penguin mascot must be an actual, locally installed .vrm model.
- Use babylon-vrm-loader 2.0.0 and the real VRM manager/skeleton/morph target data.
- No humanoid may be produced from primitives, spheres, cylinders, cones, boxes, procedural mesh, SVG silhouettes, emojis or placeholder drawings.
- Stage geometry may use Babylon primitives; character geometry may not.
- No generated placeholder or fallback character if a model is missing or fails to import.
- Lock exact filename, source registry, upstream model name, source URL, license and SHA-256 in game/assets/avatars/manifest.json.
- Reuse the same locked VRM model for every scene.
- The five selected CC0 bases are demo candidates, not claims of custom official likeness approval. Human visual review is required before production.

## 3. Direct browser Piper neural TTS only
- Piper ONNX inference executes in the browser through @realtimex/piper-tts-web and onnxruntime-web; not server-side, recording or hosted API.
- Include model ONNX weights, matching JSON, original MODEL_CARD, attribution, phonemizer .wasm and .data, ONNX Runtime WASM, and bundled JavaScript.
- Cache the included ONNX model in OPFS using the exact upstream key expected by the pinned Piper wrapper, then use local-only WASM paths. Runtime network fallback is prohibited.
- Use the model's real speaker_id_map for distinct speaker IDs and provide voice selection.
- Every dialogue line can be generated from its text. Play, Pause, Stop and Replay controls are mandatory.
- Browser speechSynthesis, remote TTS, audio recording, microphone, fake tone, oscillator, silent WAV or prerecorded audio pretending to be neural speech are forbidden.
- If a model or inference runtime is missing, show an error; do not substitute another speech engine.

## 4. One chapter and stable story
- Exactly one playable chapter: The Message at 08:13, 35 dialogue lines.
- Preserve two choice points and both alternate endings.
- Preserve original Indonesian and English 24-page source scripts.
- All player-facing UI remains English.

## 5. Reproducible source-only monitoring
- tools/provision_demo_assets.py downloads pinned sources, checks CC0 registry evidence, validates VRM GLB/extension data, and calculates SHA-256 hashes.
- tools/build_web_runtime.mjs builds the offline browser bundle and copies local WASM dependencies.
- tools/check_offline_game.py fails if Three.js, primitive humanoid functions, real model files, Piper ONNX, phonemizer WASM/data, ONNX Runtime WASM, or voice controls are missing.
- .github/workflows/demo-branch-tests.yml provisions, builds, checks, then commits resulting assets directly into this source branch.
- Do not publish GitHub Releases, ZIP packages, or Actions artifacts from this demo branch.
- Do not claim full testing until real model import and actual Piper speech output are exercised in a browser.
