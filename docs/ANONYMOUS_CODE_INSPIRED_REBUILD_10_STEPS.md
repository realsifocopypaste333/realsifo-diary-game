# IDOL PINGUIN — Total Rebuild: 10 Mandatory Production Gates

**Target:** an original, cinematic 3D anime cyber-thriller visual novel with the presentation ambition of a premium hacking / science-fiction visual novel such as ANONYMOUS;CODE. The reference is limited to broad craft principles—high-impact scene composition, signal/glitch motifs, readable cyber interfaces, mystery pacing and cinematic editing. This project must not copy that game's characters, plot, dialogue, artwork, logo, music, UI composition, source code or proprietary assets.

**Player-facing language:** English only. Indonesian source notes may remain in repository documentation, but every in-game menu, line, caption, subtitle, voice, tutorial, error and credit entry must be English.

**Current status:** this is a rebuild specification and quality gate. The former game/ runtime and idol-penguin-offline-preview-v1 ZIP are prototypes built with simple procedural placeholder meshes. They are not accepted as the target game. Do not call the target complete, high-fidelity, fully voiced, model-locked or production-ready until the gates below have independently passed.

## Product concept — IDOL PINGUIN: ZERO TRACE

A near-future campus cyber-thriller about a creator who receives a message from a version of tomorrow, a privacy breach that seems to have happened before it was committed, and a group of young systems thinkers trying to understand a clock that is disagreeing with reality. The mystery must be solved through careful observation, ethical investigation, accurate GNU/Linux and network knowledge, and trust between characters—not through magical terminal commands or glorified intrusion.

The player's choices shape trust, evidence quality and which people are protected. The core mystery has a coherent canonical solution; branches change what the player learns, who they confide in and how they reach the ending, not the underlying technical facts.

## The ten gates

### Gate 1 — Rewrite the story and lock the English experience

**Build**
- Write a new original 24-chapter English script, not a line-by-line paraphrase of the existing script and not a copy of ANONYMOUS;CODE.
- Establish a strong central mystery, clear causality, escalating discoveries, character-specific motivations, emotionally earned turns, fair clues, meaningful choices and at least three endings with an internally consistent canonical truth.
- Give each principal an arc: Shila moves from public certainty to responsible truth-telling; Realsifo learns to explain without controlling; Silvia turns caution into leadership; Handoko becomes more than comic relief; Idol Penguin becomes the visual identity of the group, not a speaking substitute for the cast.
- Put every technical claim through a GNU/Linux source check. Preserve exact command spelling, flags, expected environment and caveats. Distinguish a real command from a fictional interface effect.
- Create chapter/scene/line IDs that never change when dialogue is edited. Dialogue is data, not embedded in rendering code.

**Pass evidence**
- All 24 chapters, all endings and every choice path are complete in English.
- Continuity, terminology, character voice and subtitle length checks pass.
- An independent reader review finds no copied protected expression and no unexplained story contradiction.

### Gate 2 — Approve beautiful, distinct 3D anime character identities

**Build**
- Produce concept sheets for front/side/back, face close-up, palette, silhouette, outfit layers, accessories, neutral expression and emotional expression sheet for Shila, Realsifo, Silvia, Handoko and Idol Penguin.
- Source or commission one distinct high-quality rigged model for each lead. A single reused base with different colours is not acceptable. The penguin must be a real separate penguin character model.
- Principal models must have stable canonical IDs and exact model file SHA-256s. Lock face, hair, body proportions, outfit, eye design, accessories, textures, materials, skeleton, rest pose and facial blend-shape map.
- Require redistribution, modification, commercial-use and character-performance permissions appropriate to the intended release. Record the actual model metadata and external license; never infer license rights from the file format, hosting site or the authoring application.
- Background candidates remain a separate pool until individually approved. The existing 300 generic VRM models are candidates only and must never be randomly assigned to the principal cast.

**Pass evidence**
- Five approved model files, five immutable provenance/permission records, five hashes, five concept sheets and signed visual review.
- Contact sheets show each model in neutral, happy, worried, surprised and focused states, plus the same camera/lighting across all recurring sets.
- No lead remains a box/sphere/cone placeholder.

### Gate 3 — Build a proper local VRM/GLB rendering pipeline

**Build**
- Use a pinned, mutually compatible Three.js and @pixiv/three-vrm combination. Keep every runtime library, decoder, shader and license notice inside the package.
- Import VRM 0.x / VRM 1.0 only where explicitly supported by the pinned importer; record version handling rather than silently accepting unsupported files.
- Normalize unit scale, forward axis, root bone, skeleton map, material pipeline, texture colour space, transparent hair sorting, spring bones, look-at, blink and VRM expressions.
- Build a character registry keyed by immutable IDs. Scenes refer to IDs, never filenames chosen ad hoc.
- Add error handling: missing or invalid model prevents release validation and reports the exact path/model ID. There is no silent procedural character fallback.

**Pass evidence**
- All five approved models load locally through file:// in Firefox.
- Rig, hair, eye, material, expression, spring-bone, scale and camera framing tests pass.
- Each model's checksum at runtime matches the approved character-lock record.

### Gate 4 — Replace primitive sets with cinematic 3D locations

**Build**
- Create a unified art direction: polished anime-realistic proportions, controlled cel/toon shading, tasteful outlines, coherent skin/hair response, cinematic key/fill/rim lighting, atmospheric depth and restrained bloom.
- Build complete story locations: modern campus exterior, corridor/classroom, media studio, home workspace, computer/network lab, server facility, city transit/night street, event venue and rooftop.
- Use licensed modular props, foliage, furnishings, devices, signage and FX. Kenney props and Poly Haven HDRIs are building blocks, not a finished anime set.
- Design each scene as a shot plan: establishing view, two-shot, active-speaker close-up, reaction close-up, insert shot and transition. Camera motion must be intentional, smooth and skippable.
- Maintain one scale guide, colour script, lens/camera guide and lighting profile. Keep texture budgets and a GPU/memory fallback for low-end integrated graphics.

**Pass evidence**
- Each story scene has a scene manifest listing its exact models, props, lights, camera marks and audio IDs.
- Every recurring location has a reviewed screenshot/contact sheet. No primitive blockout is present in release scenes.
- Frame-time, texture memory and load-time budgets pass on both a desktop GPU and a modest integrated-GPU profile.

### Gate 5 — Rebuild the visual-novel UI and story runtime

**Build**
- Replace the previous plain overlay with a deliberately art-directed cyber interface: elegant typography, layered panels, restrained scan/glitch transitions, evidence timeline, chapter/scene navigation and cinematic dialogue cards.
- Dialogue UI includes speaker portrait/name, English subtitle, voice playback, auto, skip, history, backlog, settings, save/load, choices and chapter recap.
- Implement deterministic story state: line ID, choice flags, evidence graph, trust values, ending state, checkpoints and versioned saves.
- Support keyboard-only navigation, predictable focus, screen-reader text, text scaling, subtitle background/contrast, reduced motion and volume controls.
- The package must be a static offline website: local relative resources, no server and no network runtime. Avoid relying on browser Web Speech APIs for required dialogue.

**Pass evidence**
- A complete playable vertical slice from scene introduction through the first major reveal is stable.
- Every choice can be replayed and has deterministic outcomes. Saves restore exact line, choices, evidence, volume and accessibility settings.
- Firefox file:// and Chromium file:// smoke tests pass with the network disabled.

### Gate 6 — Deliver complete per-character English TTS

**Build**
- Benchmark the existing Piper bank against Kokoro-82M. Kokoro is a candidate because its upstream model card declares Apache-2.0; inspect the exact pinned voice/model files and any phonemizer/inference dependencies before shipping. Piper voices must retain their individual model cards and dataset terms.
- Select a distinct voice profile for each principal only after blind listening tests for clarity, natural prosody, emotional range and suitability. Do not use one generic voice for everyone.
- Prefer pre-rendered, per-line OGG assets in the distributable ZIP. This allows reliable playback from Firefox file:// without shipping a large inference runtime or calling an online service.
- Store an audio manifest mapping immutable line ID → character ID → audio filename → duration → checksum → voice model ID → voice profile ID → license/model-card reference.
- Generate per-line timing/phoneme or viseme metadata. Lip animation must match that exact line's rendered audio; no arbitrary mouth flapping.
- Include complete narration and every spoken character line. If an intentionally silent line exists, declare it explicitly in the dialogue schema.

**Pass evidence**
- Every dialogue line has a valid local audio mapping or an explicit silent: true marker.
- Each character has a distinct, reviewed voice identity. Audio plays, pauses, resumes, stops and replays; subtitles and facial timing stay synchronized.
- Zero missing/zero-length audio clips; all audio file hashes match the voice manifest.
- Coqui XTTS-v2 under CPML is excluded from the distributable/commercial path unless a separate suitable license is obtained; the upstream CPML states non-commercial-only use.

### Gate 7 — Add believable character performance and lip sync

**Build**
- Build animation layers for idle/breathing, blink, look-at, listen, talk, head turns, hand gestures, pointing, walking, sitting, reactions, celebration and emotional transitions.
- Map VRM expressions/blendshapes to a canonical set: neutral, happy, sad, angry, surprised, relaxed, blink, aa, ih, ou, ee, oh. Preserve per-character tuning.
- Drive speaking mouth shapes from line-specific viseme/phoneme timestamps or a tested approximation generated with the speech clips. Drive body gestures from the script's performance tags.
- Direct performance per shot: avoid every character blinking or gesturing identically. The active speaker gets focus; listeners have restrained reaction acting.
- Support reduced-motion mode, skipped dialogue and interruption without leaving stuck animations.

**Pass evidence**
- Each principal has a reviewed performance sheet and lip-sync clips from quiet and fast dialogue.
- No character identity, rig or expression map changes between scenes.
- Performance remains stable through auto, skip, replay, save/load and scene transitions.

### Gate 8 — Complete a curated, story-matched music and soundscape

**Build**
- Use original compositions and CC0 / CC BY / compatible CC BY-SA tracks where redistribution and adaptation are allowed. Create themes for mystery, emotional reflection, investigation, suspense, friendship, revelation and endings.
- Build a layered soundscape: room tone, campus ambience, keyboard/interface interaction, phone alerts, notification motifs, room transitions, cinematic impacts and mascot cues.
- Keep music, ambience, UI sounds, foley, voice and dialogue ducking on separate buses, each with independent volume settings.
- Record exact source, creator, license version, credit text, modifications, source archive hash and per-file SHA-256.
- NCS tracks are excluded unless a separate explicit game/media redistribution license is obtained. NCS's standard creator-video terms are not a blanket CC license.

**Pass evidence**
- Every used audio file is in the manifest and has a matching notice. No unknown or incompatible license enters the ZIP.
- Listening tests confirm there are no clipped peaks, loops with clicks, broken transitions or voice-masking mixes.
- Story chapters have intentional sound cues; no placeholder beeps remain.

### Gate 9 — Verify GNU/Linux content and visual authenticity

**Build**
- Capture or source authentic GNU/Linux screenshots from their original project/vendor pages or Wikimedia Commons file records. Preserve exact source URL, creator, date/version, license and changes. Never invent a desktop image or imply an archival screenshot is a current release.
- Prefer reproducible screenshots captured from an identified Debian Testing virtual machine when showing current interfaces; archive the capture environment and tool versions.
- All commands must be real GNU/Linux commands with correct syntax and flags. Check command semantics against upstream manuals and package documentation.
- For every terminal output, record whether it was captured on the named system or is an explicitly labelled teaching example. Never fabricate output and label it real.
- Test keyboard controls, subtitles, contrast, font sizing, screen-reader names, reduced motion, volume controls and no-audio navigation.

**Pass evidence**
- Every image and technical source has a citation and exact license notice.
- The terminal examples are verified against Debian Testing. The simulated terminal is clearly labelled and cannot execute commands on the host.
- Accessibility and content checks pass for every menu and chapter.

### Gate 10 — Package, test, publish, then consider merging

**Build**
- Create one offline ZIP with a root index.html, complete JS/CSS runtime, local Three.js/VRM libraries, five approved models, all textures/props/scene assets, pre-rendered voice audio and viseme timelines, music, SFX, screenshots, story, save schema, license notices and per-file SHA-256 manifest.
- No CDN, remote font, online image/audio, fetch/XHR/WebSocket, account, install step, web server or external API may be needed after extraction.
- Run JS/Python/shell checks, asset-path and hash checks, VRM import checks, audio audit, story-choice tests, ZIP CRC, package integrity and security checks.
- Run Firefox headless on the extracted ZIP using a real file:// URL with outbound networking disabled. Capture screenshots, console/network logs, chapter coverage, audio playback evidence, character loading, lip-sync and save/reload. Run an additional manual Debian/Linux test before final release.
- Keep the previous preview release labelled as a prototype; do not silently replace it with an untested archive.

**Pass evidence**
- All earlier gates pass, all tests are green, and the exact released ZIP is downloaded and inspected.
- Published release size, asset inventory and SHA-256 match the built archive.
- Only after user-facing acceptance and independent evidence should a PR to master be opened. Never force-push or reset master.

## Hourly monitor protocol

The existing hourly task must:
1. Inspect only anonymous-code-inspired-rebuild, the latest exact HEAD and recent commits.
2. Inspect workflow runs, each job and every failing step's complete logs; queued/cancelled is not a pass.
3. Identify the earliest incomplete gate and record evidence/blockers.
4. Write a three-step micro-plan before making changes.
5. Make one bounded code/asset change on this branch, with a regression test.
6. Run the focused test, then all relevant CI checks.
7. Inspect the produced artifact and download/examine it when supported.
8. Verify every newly added asset and license against exact source, model metadata, attribution and SHA-256.
9. Report time in Asia/Jakarta, branch/HEAD, gate, commit/files, test counts, workflow IDs, package hash and remaining blockers.
10. Never claim a gate passed without the actual evidence; never weaken tests to make CI green. Notify only on a material fix, verified package, regression or blocking issue.

## Current blockers (must not be hidden)

- No approved production VRM identities for the five canonical characters are currently locked.
- Existing 300 VRM files are a candidate pool only; they are not the finished cast.
- Existing 3D environment and HDRI libraries are asset banks, not complete anime locations.
- Piper voice models exist as a separately released asset pack, but are not integrated into the former browser runtime.
- No complete pre-rendered English dialogue voice bank, line alignment, or character-specific lip sync has passed testing.
- The previous ZIP uses simple procedural placeholder meshes; it is a prototype and does not satisfy the 3D model quality gate.
