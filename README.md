# IDOL PINGUIN — Babylon.js 3D Anime Visual Novel

**An offline-first, story-driven 3D anime visual novel** about friendship, digital privacy, GNU/Linux, Free Software, and creative freedom.

IDOL PINGUIN follows Shila and her friends at Komputek School. A suspicious sign-in notification and an unexpected photo leak lead them to learn about account security, privacy, GNU/Linux, free software, creativity, and community.

This repository is being migrated to a **Babylon.js-only runtime**. Babylon.js is the sole approved 3D renderer for the canonical game. Three.js is not an alternative, fallback, or supported dependency.

> **Project status — migration in progress:** the `demo-sifo-diary-game` branch contains a playable one-chapter Babylon.js demo with local VRM candidate models and browser-side Piper ONNX speech. The `babylon-master-overhaul` branch is the integration/work branch for bringing the Babylon.js architecture and its validation rules toward the canonical game. The full 24-chapter experience, final approved character identities, complete dialogue voice coverage, and release-grade offline verification must not be considered complete until their acceptance tests pass.

## Branch guide

| Branch | Purpose | Status |
|---|---|---|
| `demo-sifo-diary-game` | Playable Babylon.js proof-of-concept: Chapter 01 | Demo; one chapter |
| `babylon-master-overhaul` | Integrate the Babylon.js architecture into the canonical project | Work in progress |
| `master` | Canonical project branch | Do not assume Babylon.js migration is complete until the migration is merged and verified |

Use the demo branch to try the current chapter. Use the overhaul branch to follow the migration work.

## Engine and runtime architecture

- **Babylon.js only** for the HTML5 canvas 3D renderer. The exact Babylon.js version and loader versions are pinned in the package manifest.
- **No Three.js:** no dependency, import, renderer, fallback, vendor bundle, or build-time download.
- **Local-first assets:** game runtime libraries, models, textures, audio, fonts, and voice assets must be bundled locally. No CDN or remote API is required during gameplay.
- **Node.js + npm** provide the JavaScript toolchain, bundling, local development server, and any local runtime services required by the canonical build.
- **Real character assets:** recurring cast members must use actual imported and reviewed VRM/model files. Procedural primitive humanoids, emoji, silhouettes, and random avatar substitutions are not acceptable character implementations.
- **Stable character identity:** one reviewed model, rig mapping, proportions, materials, outfit/accessory identity, and voice mapping per canonical character. Record provenance and SHA-256 in the character lock manifest.
- **Piper neural TTS:** dialogue speech must use local Piper ONNX voice weights with matching configuration, model card, dataset notices, phonemizer/runtime dependencies, and stable speaker mapping. Browser `speechSynthesis`, beeps, oscillators, and remote TTS APIs are not substitutes.
- **Offline runtime:** after setup/provisioning, gameplay must work with external network access blocked. Loopback calls to a local service are allowed where documented.

The binding requirements are documented in [docs/ENGINE_AVATAR_TTS_RULES.md](docs/ENGINE_AVATAR_TTS_RULES.md).

## Current playable demo

The current demo is on [`demo-sifo-diary-game`](https://github.com/realsifocopypaste333/realsifo-diary-game/tree/demo-sifo-diary-game).

It currently contains:

- One playable chapter: **The Message at 08:13**.
- 35 dialogue lines, four scene changes, two player choices, and two alternate endings.
- Four locations: courtyard, garden, computer lab, and auditorium.
- Five imported VRM demo candidates and local browser Piper ONNX speech assets.
- Dialogue history, local save/continue, settings, skip/auto-read, and voice playback controls.
- Local Kenney CC0 interface sound effects.

**Character caveat:** the five generic CC0 VRM models are demo candidates. They are not yet approved canonical likenesses for Shila, Realsifo, Silvia, Handoko, or Idol Penguin. Final assignment requires visual review, rig/import validation, provenance, licensing checks, and recorded hashes.

### Try the demo on GNU/Linux

Requirements for initial setup: Git, Python 3.11+, Node.js 22+, npm, and internet access to install dependencies and provision pinned assets.

```bash
git clone --single-branch --branch demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game

npm install
python3 tools/provision_demo_assets.py
npm run build
python3 tools/check_project_content.py
python3 tools/check_offline_game.py

npm run serve
```

Open http://127.0.0.1:8000/ in a modern Firefox or Chromium browser. Use the local server rather than opening the HTML file with `file://`; the server supplies the cross-origin isolation headers required by browser WASM.

Initial dependency installation and asset provisioning may need internet access. Offline gameplay is a separate acceptance test and must be verified with external networking blocked.

## Canonical game target

The Babylon.js migration must preserve the complete story and established visual-novel behavior while replacing the old renderer and runtime architecture.

### Story and player experience

- Preserve all 24 English story chapters and the Indonesian source text.
- Keep the four named friends and the distinct Idol Penguin mascot.
- Preserve dialogue progression, choices, flags, chapter navigation, backlog/history, save/load, settings, skip, and auto-advance behavior.
- Keep the English edition as the default in-game language.
- Do not silently remove scenes, dialogue, player choices, or story characters to make the migration easier.

Primary story files:
- English script: [story/MAIN_STORY_IDOL_PINGUIN_EN.md](story/MAIN_STORY_IDOL_PINGUIN_EN.md)
- Indonesian source: [story/MAIN_STORY_IDOL_PINGUIN_ID.md](story/MAIN_STORY_IDOL_PINGUIN_ID.md)

### Canonical characters and 3D scenes

The five principal identities are Shila, Realsifo, Silvia, Handoko, and Idol Penguin. Each must have a reviewed, stable model assignment. Idol Penguin must remain a distinct penguin model, not a humanoid avatar.

The planned reusable locations include the school entrance and courtyard, classroom and corridors, computer laboratory, home/study desk, creative workshop, recording studio, auditorium, FOSS community booth, and rooftop.

A model found in an asset bank is only a candidate. Downloading or importing it does not mean it has been visually approved or assigned to a canonical character.

### Voice and audio

- Use real local Piper neural inference with actual ONNX weights.
- Provide Play, Pause, Stop, Replay, voice selection/mapping, speed, and volume controls.
- Every playable dialogue line, including narration, must be eligible for speech playback.
- Keep voice, music, ambience, and sound effects on separate audio buses.
- Keep model cards, dataset terms, source URLs, licenses, and hashes with redistributed voice assets.
- Do not bundle NCS music without a separate license that explicitly permits game/media redistribution.

### Offline and reproducible distribution

The target release is a self-contained offline package built from the same Babylon.js source and dependency lock used by CI. It must include all runtime libraries, models, textures, audio, fonts, voice weights/configuration, WASM/native dependencies where applicable, license notices, and attribution records.

The release pipeline must generate an inventory and SHA-256 checksums from the actual packaged files. A clean extracted copy must launch and complete gameplay tests with external network access disabled.

No release ZIP or production-ready claim should be made merely because documentation, static checks, or a demo workflow succeeds.

## Migration acceptance gates

The canonical migration is complete only when all applicable gates pass:

1. **Engine exclusivity:** Babylon.js is the only renderer. No Three.js dependency, source import, vendor file, build reference, or fallback remains in source, dependencies, or packaged output.
2. **Babylon runtime:** the canonical game canvas initializes Babylon.js and loads local scene assets through the pinned loaders.
3. **Story preservation:** all 24 chapters, Indonesian source files, dialogue, choices, and save/continue behavior are preserved and regression-tested.
4. **Character approval:** all five canonical characters have reviewed model assignments, exact file hashes, source/license records, and stable identities across scenes.
5. **Piper integration:** actual local ONNX inference produces audible speech for every playable dialogue line, with working playback controls and stable voice mappings.
6. **Offline operation:** a clean setup can run the game with external networking blocked; no CDN, remote asset, or remote speech request is needed during play.
7. **Runtime QA:** browser tests cover scene loading, dialogue, choices, save/load, VRM import, audio playback, and error handling.
8. **Linux QA:** test results identify the actual Linux distribution, browser, and hardware used. Do not claim hardware compatibility without measurements.
9. **Licensing:** every distributed asset has verified provenance, license, attribution where required, and hash.
10. **Release integrity:** the official offline package is built from the validated Babylon.js source, passes clean-extraction tests, and includes checksums and third-party notices.

Static checks, CI builds, browser visual/audio tests, and offline network-blocked tests are separate evidence categories. Report each accurately; one does not imply the others passed.

## Build, test, and development

Use the package scripts and validation tools present on the branch being tested. The demo branch currently provides:

- `npm run build` — bundle the browser runtime.
- `npm run serve` — serve the demo locally with the required headers.
- `tools/check_project_content.py` — validate expected project/story content.
- `tools/check_offline_game.py` — validate demo runtime and offline asset expectations.

The canonical overhaul may evolve its scripts as the full 24-chapter runtime is integrated. Do not copy demo-only commands into the canonical release instructions unless they exist and pass on that branch.

GitHub Actions results are evidence for the specific workflow and commit tested. A green CI run does not by itself prove browser rendering, audible speech, or operation with external networking blocked.

## Project documentation

- [Engine, avatar, and TTS rules](docs/ENGINE_AVATAR_TTS_RULES.md)
- [10-stage production roadmap](docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md)
- [Character and visual bible](docs/CHARACTER_AND_VISUAL_BIBLE.md)
- [Third-party asset licenses](docs/THIRD_PARTY_ASSET_LICENSES.md)
- [GNU/Linux sourcebook](docs/GNU_LINUX_SOURCEBOOK.md)
- [Third-party notices](third_party_notices.md)

## License and asset provenance

The game does not have one blanket license for every component. Story, original code, engine, models, voice weights, sound effects, screenshots, and other third-party assets retain their own licenses and conditions.

Every distributed asset must retain its source, creator/attribution, exact license, modification notes where relevant, and SHA-256 record. See [LICENSE-CODE.md](LICENSE-CODE.md), [docs/PROJECT_CONTENT_LICENSES.md](docs/PROJECT_CONTENT_LICENSES.md), and [docs/THIRD_PARTY_ASSET_LICENSES.md](docs/THIRD_PARTY_ASSET_LICENSES.md).

**Project principle:** preserve the complete story, keep canonical character identities consistent, use Babylon.js exclusively, ship only verifiably licensed local assets, and never call the game finished until the full build has passed browser, audio, save/load, and network-blocked offline tests.
