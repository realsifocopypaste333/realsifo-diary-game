# Mandatory Game Engine, VTuber, and Offline TTS Policy

**Applies to:** `master`, the canonical IDOL PINGUIN game, its build, and its automated monitoring. This policy must not be replaced by demo-only rules.

## 1. One 3D engine: Babylon.js

- Use **Babylon.js** as the only game renderer on the HTML5 canvas.
- Use **Node.js + npm** for the game toolchain, bundling, local server, and offline TTS service.
- Three.js is forbidden. Remove its runtime import, vendor bundle, license file, builder download, build manifest fields, and checks. Do not retain Three.js as a secondary or fallback engine.
- Do not silently add a different renderer or engine. Any engine change requires an explicit project-owner instruction.
- Keep all runtime libraries local; no CDN or network request is allowed for normal gameplay.
- CI must fail as soon as Three.js or another renderer is reintroduced.

## 2. Actual VRM/VTuber models only

- Use the real VRM model files in the repository's published CC0 avatar banks (100Avatars R1/R2/R3 and the validated community bank) through a Babylon-compatible VRM loader.
- Do not use procedural primitive-mesh humanoids, toy-like placeholders, emoji, generated silhouettes, or shape-built characters as substitutes for Shila, Realsifo, Silvia, Handoko, or Idol Penguin.
- Do not silently fall back to a placeholder if a VRM is missing or fails to load. Show an actionable asset error.
- Lock one reviewed model per story character. Preserve source collection, creator, license, source URL, original filename, SHA-256, rig/scale, visual review, and validation status in `assets/CHARACTER_MODEL_LOCKS.json`.
- A generic avatar is only a candidate. Never assign it to a canonical character merely because it is first in a folder.
- Idol Penguin must use a real penguin VRM/model, not spheres/cones assembled at runtime.
- The same approved model and identity must be used in every scene; no random model selection across scene transitions.

## 3. Genuine local neural TTS

- Dialogue speech must be synthesized by the local **Piper neural TTS** engine using actual ONNX voice weights.
- Node.js runs the local Piper inference service. It must not use remote TTS APIs at runtime.
- The published English Piper bank is a resource source, not proof that speech has been integrated. Install the actual ONNX files together with matching JSON configs, model cards, and dataset attribution.
- Every playable dialogue line, including narrator and character lines, must be playable. Provide direct Play, Pause, Stop, replay, voice selection/mapping, speech speed, and volume controls.
- Bind stable voice identity to every cast member and narrator. Do not guess speaker IDs before listening and reviewing samples.
- Microphone recording, user-recorded placeholders, browser `speechSynthesis`, oscillators/beeps, or procedural tones are not TTS and must never be used as substitutes for dialogue speech.
- Keep voice, music, ambience, and SFX in separate audio buses.
- Offline means that the runtime, ONNX weights, voice configuration, phonemizer data, and native dependencies are all present locally and a test succeeds with external networking blocked. Loopback-only requests to the local Node service are permitted.

## 4. Canonical branch and build rules

- This policy governs the actual `master` project, not `demo-sifo-diary-game`.
- Keep the complete 24-chapter source/story and current save/choice behavior while migrating the engine.
- Do not claim VRM, TTS, lip-sync, or offline operation is complete until actual model files and voice weights have been loaded and tested.
- Preserve every asset's original license and attribution. Unknown or incompatible assets must be rejected.
- Automated monitoring must check engine exclusivity, real model locks, local voice weights, and offline runtime requirements. The build workflow must run the same policy gate before it can package anything.

## 5. Acceptance gates

1. The only renderer is Babylon.js; no Three.js dependency, import, vendor file, or build reference remains.
2. Babylon.js renders the game canvas and imports local VRM models through the pinned Babylon VRM loader.
3. All five canonical character identities are mapped to real, reviewed model files with verified hashes and stable scene-to-scene identity.
4. All dialogue lines can generate real audible Piper speech from local ONNX models.
5. Play/Pause/Stop/replay and voice controls work; speech playback is synchronized with the displayed line.
6. The game works after setup with external networking blocked.
7. Engine-policy, asset, JavaScript, and browser runtime checks pass on `master`.
