# IDOL PINGUIN — Chapter 01 Offline 3D Anime Visual Novel Demo

**One complete 3D Anime Visual Novel chapter**, built with Babylon.js, real VRM VTuber models and direct browser Piper neural TTS.

The playable chapter is **The Message at 08:13**. Shila receives an unsettling message at Komputek School and learns to preserve evidence, verify account activity through official settings, remove public location clues, and ask trusted people for help. Two player choices lead to two endings. The full Indonesian source and English adaptation remain preserved in story/MAIN_STORY_IDOL_PINGUIN_ID.md and story/MAIN_STORY_IDOL_PINGUIN_EN.md.

> **Scope:** exactly one playable chapter, 35 dialogue lines, four scene changes, five real VRM models, two player choices and two endings. This is a focused demo and is **not yet a finished or production-ready commercial game**. Generic CC0 VRM models are stable demo candidates, not approved custom likenesses; human visual review is still required.

## Strict engine, avatar and voice rules

- **Babylon.js is the only canvas 3D engine** (pinned 5.19.0).
- Three.js is prohibited: no dependency, renderer, runtime, fallback or vendor file.
- Humanoid characters may only be imported real .vrm models. Primitive-mesh humanoids, generated figures, silhouettes, emojis and placeholder avatars are prohibited.
- Five original, unmodified public CC0 VRM files are provisioned and committed: Jenny, Kiba, Juanita, Bruno and the dedicated ChillPenguin model. Exact model paths and SHA-256 values live in game/assets/avatars/manifest.json.
- **Piper neural TTS runs directly in the browser.** The pinned LibriTTS-R ONNX weights, matching JSON, MODEL_CARD, local Piper phonemizer WASM/data and ONNX Runtime Web WASM are shipped as local game assets.
- Voice is generated from dialogue text by local ONNX inference. Play, Pause, Stop and Replay are available. Character speaker IDs are distinct and selectable.
- No browser speechSynthesis, microphone, recording, oscillator/beep or network voice API is used.
- The 151 Kenney UI/interface sound effects are real local OGG files under CC0 1.0.
- Once provisioned, all story, 3D models, voice weights, browser runtime, WASM and sound effects are local. Runtime has no CDN or remote asset requirement.

## Run on GNU/Linux

Requirements for first checkout and provisioning: Git, Python 3.11+, Node.js 22+, npm, and internet access to fetch the pinned open assets. The game itself runs locally after setup.

~~~bash
git clone --single-branch --branch demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game

npm install
python3 tools/provision_demo_assets.py
npm run build
python3 tools/check_project_content.py
python3 tools/check_offline_game.py

npm run serve
~~~

Open http://127.0.0.1:8000/ in a modern Firefox or Chromium browser. Use Play for any dialogue line, or enable Automatic Piper voice playback in Settings. The local server adds cross-origin isolation headers needed by browser WASM. Do not open index.html with file://; use the included loopback server.

The Demo Branch — Babylon, VRM and Piper Validation workflow provisions and verifies these assets on pushes. It commits resulting model, voice, WASM and bundled runtime files directly into this branch. A later clone therefore does not need a build-time network connection. The workflow creates **no GitHub Release, ZIP archive or Actions artifact**.

## Included in this one-chapter demo

- Four 3D locations: courtyard, garden, computer lab and auditorium.
- Five distinct VRM files, loaded through babylon-vrm-loader and reused across scene transitions.
- Four human cast bases and a separate penguin mascot.
- One English Piper multi-speaker model (LibriTTS-R, 904 speaker IDs), local configuration and model card.
- Browser-side Piper phonemization and ONNX inference, voice speaker selection and Play/Pause/Stop/Replay.
- 151 authentic Kenney CC0 OGG interface/sound effects.
- Two meaningful choices, two alternate endings, dialogue history, local save/continue, auto-read, skip, settings and credits.

## Asset provenance

| Asset | Source and license | Local record |
|---|---|---|
| Jenny #281, Kiba #213, Juanita #252, Bruno #233 | Polygonal-Mind 100Avatars R3; public CC0 project | game/assets/avatars/manifest.json |
| ChillPenguin #160 | Polygonal-Mind 100Avatars R2; public CC0 project | game/assets/avatars/manifest.json |
| Piper en_US-libritts_r-medium | rhasspy/piper-voices v1.0.0; MIT model repository with LibriTTS-R dataset terms | game/assets/voices/en/ |
| Browser Piper phonemizer | @diffusionstudio/piper-wasm 1.0.0 | game/assets/piper-runtime/ |
| ONNX Runtime Web | onnxruntime-web 1.22.0 | game/assets/piper-runtime/onnx/ |
| Kenney sound effects | Interface Sounds + UI Audio, CC0 1.0 | game/assets/audio/ |

The VRM library consists of generic source models, not canonical official likenesses. Exact hashes, source URLs and import records remain in the manifest. Do not silently replace the model assigned to a character. Keep model cards, license and dataset notices with voice data.

## Music and media policy

No procedural or oscillator-generated music is used as a substitute for a real recording. NCS tracks are excluded unless a separate game/media redistribution license is obtained. Additional CC0 or CC BY music may be added only after the exact recording, creator, license, source, hash and loop suitability have been checked. The game does not claim to include music that has not been downloaded and verified.

## Story and project documents

- English in-game script: story/MAIN_STORY_IDOL_PINGUIN_EN.md
- Preserved Indonesian source: story/MAIN_STORY_IDOL_PINGUIN_ID.md
- Ten-stage production roadmap: docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md
- Character design and model locks: docs/CHARACTER_AND_VISUAL_BIBLE.md
- Engine, avatar and TTS policy: docs/ENGINE_AVATAR_TTS_RULES.md
- Third-party license guide: docs/THIRD_PARTY_ASSET_LICENSES.md
- GNU/Linux sourcebook: docs/GNU_LINUX_SOURCEBOOK.md
- Third-party package notices: third_party_notices.md and the attribution files beside the assets.

This is an **offline 3d anime visual novel** one-chapter source demo. The repository retains source scripts and licensing records while making Chapter 01 runnable from local assets.


## Hybrid authoring direction (demo2)

The browser game continues to use **Babylon.js as its only runtime engine**. Godot is an optional editor for scene blockouts and layout experiments; Blender is used for character and animation production. Neither Godot nor Blender is required by players at runtime. See [the hybrid pipeline and acceptance gates](docs/HYBRID_GODOT_BABYLON_VN_PIPELINE.md). The story, cast roles, chapter structure, five locked VRM demo models, and local Piper TTS remain protected.
