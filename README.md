# IDOL PINGUIN: ZERO TRACE
## Original 3D Anime VTuber Cyber-Thriller Visual Novel

**A cinematic, character-led 3D anime visual novel about an impossible upload, digital identity, privacy, friendship, and a mystery hidden inside ordinary technology.**

ZERO TRACE is an original English-language cyber-thriller. At 00:13, creator Shila receives a video attributed to her own account. Its displayed publication time is seven minutes ahead of the device clock, and it shows a stage light failing during the next day's campus showcase. Shila and her friends investigate the timeline carefully, preserve evidence, protect private information, and uncover the human cause behind the impossible-looking event.

The game takes inspiration only from the broad cinematic presentation of premium science-fiction visual novels such as ANONYMOUS;CODE. All characters, story, dialogue, costumes, locations, graphics, music, interface and game code are original. No proprietary character, plot, scene, artwork, logo, soundtrack or interface is copied.

## Real 3D VTuber preview — not a primitive mock-up

The previous procedural-primitive browser prototype is **not** the current product preview. The rebuild requires authentic rigged VRM/GLB anime characters with detailed hair, clothing, materials, a humanoid skeleton, facial blendshapes, expressions, SpringBones and animation.

### The four-lead model pack being evaluated

[Cyber-Fantasy 3D Avatar Pack #1 — four rigged VRM + GLB avatars](https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1)

The creator advertises four distinct models (approximately 27.6k–38.2k triangles each), 129–162 bones, 15 facial expressions, SpringBones and a CC0 1.0 license. This is the first full-cast source being evaluated. The fantasy accessories and outfits must be reviewed and redesigned for the ZERO TRACE campus/cyber-thriller story. **No model has been mapped to a named lead or approved yet.**

### Actual interactive 3D model viewers

These are real, rigged 3D VRM pages with model controls, not flat illustrations:

- [Massi #1589 — live 3D VTuber viewer](https://broadside2037.com/vrchat-avatars/anime-blue-hair-massi-1589) — 9,790 triangles, 17 facial expressions, CC0.
- [Kedar #6332 — live 3D VTuber viewer](https://broadside2037.com/free-vrchat-avatars/anime-cap-kedar-6332) — 9,427 triangles, 17 facial expressions, CC0.
- [Freya #4711 — live 3D VTuber viewer](https://broadside2037.com/vrchat-avatars/anime-blue-hair-freya-4711) — 9,101 triangles, 17 facial expressions, CC0.
- [Maelle #3494 — live 3D VTuber viewer](https://broadside2037.com/vrchat-avatars/anime-blue-hair-maelle-3494) — 9,101 triangles, 17 facial expressions, CC0.

These are comparison references only, not the final cast. The four-avatar LBG pack is the higher-detail primary candidate; all exact files still need acquisition, hashes, rig/material/face/animation tests and visual approval.

### The separate penguin mascot

[King Penguin — live GLB 3D viewer and download](https://vinish.dev/free-3d-models/penguins)

The source lists 27,672 triangles and six animations (Idle, Walk, Call, Flap, Slide and Swim). It is a separate species model, not a humanoid VRM. License: **CC BY 4.0**. Required credit: “King Penguin” by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Any actual modifications must be identified in the release notices.

See [REAL_3D_VTUBER_PREVIEW.md](docs/REAL_3D_VTUBER_PREVIEW.md) for the complete preview policy, current source candidates, license notes and approval gates.

## Canonical story cast

- **Shila** — creator and on-camera host; learns that public visibility is not the same as control over her data.
- **Realsifo** — systems-minded friend; learns to explain technical trade-offs and share control rather than fixing things without consent.
- **Silvia** — methodical privacy researcher; learns to balance caution with empathy and communication.
- **Handoko** — audio/visual tinkerer; learns to become dependable without taking over.
- **Idol Penguin** — a distinct penguin mascot designed by the group. It appears in campaign graphics and interludes, never as a human speaking character.

The five identities must stay visually consistent across every scene. The four humanoid models require a shared rig/scale convention, a stable outfit and material design, clear facial-expression/viseme mapping, and a cross-scene model lock. Idol Penguin keeps a separate penguin skeleton and animation set.

## Ten-stage production plan

The project follows [the strict 10-stage rebuild plan](docs/ANONYMOUS_CODE_INSPIRED_REBUILD_10_STEPS.md):

1. Rebuild and editorially lock the original English cyber-thriller story.
2. Approve the five canonical character designs and exact model licenses.
3. Acquire, hash and validate high-quality VRM/GLB models.
4. Build cinematic 3D locations and consistent materials/lighting.
5. Implement the visual-novel runtime, state machine, choices, saves and accessibility.
6. Add character acting, body animation, facial expressions, eye gaze and lip-sync.
7. Integrate per-character English voices and local line audio.
8. Add licensed music, atmosphere and sound effects.
9. Verify GNU/Linux accuracy, screenshots, accessibility and offline operation.
10. Package and test a complete ZIP through Firefox with the network disabled.

## Voice and dialogue requirements

Every audible English line must map to a stable speaker ID and an approved voice profile. The final offline package should contain pre-rendered local audio per line plus timing/viseme metadata so lip-sync is deterministic and does not depend on a network service or inconsistent browser speech synthesis.

Kokoro LiteRT and the existing Piper voices remain audition/build-time candidates until exact model revisions, files, dataset terms, voice IDs, output rights and hashes are reviewed. The Coqui XTTS-v2 CPML model is excluded from the commercial-capable package unless a separate license is obtained. No real person's voice may be cloned without explicit consent.

## Offline browser target

The final game is required to ship as one ZIP with a root `index.html` and all required local files:
- Locally pinned Three.js and three-vrm/GLTFLoader dependencies, with complete third-party notices.
- The exact approved VRM/GLB models, textures, animation data and model metadata.
- All voice clips, music, ambience and sound effects.
- English story, local UI fonts if licensed, Linux reference images, credits and per-file SHA-256 manifest.
- A local interactive 3D VTuber preview page with character switching, rotate/zoom, full-body and face views, expression controls and available animation playback.

The extracted game must open directly in Firefox through `file://`. Runtime CDN URLs, remote fonts, external images/audio, network APIs, a local server, an installer and a build tool must not be required. A generated concept render or third-party live preview link is not a substitute for testing the real local models inside the game.

## Licensing policy

No blanket license is applied to every component. Each shipped file must have a source, creator, exact license, required attribution, modification note where relevant, and SHA-256.

| Component | Candidate license / required treatment |
|---|---|
| New game source and build scripts | MIT, with project copyright and notice |
| Original ZERO TRACE story | CC BY-SA 4.0 as documented in [LICENSE-STORY.md](LICENSE-STORY.md) |
| LBG four-avatar pack | Source page claims CC0 1.0; verify exact archive and each embedded model before approval |
| Broadside comparison avatars | Source pages identify individual free models as CC0; comparison only unless exact files are selected and reviewed |
| Vinish King Penguin | CC BY 4.0; preserve the required creator credit and modification statement |
| Three.js / three-vrm | Their own pinned upstream license files and notices |
| Music, SFX, screenshots, fonts and props | Per-file/pack license and attribution; no unknown, NC or ND assets |
| NCS tracks | Excluded unless a separate explicit game/media redistribution license is obtained |
| Piper/Kokoro voice models | Model license plus each dataset/model-card condition; retain notices and exact model hashes |

See [PROJECT_CONTENT_LICENSES.md](docs/PROJECT_CONTENT_LICENSES.md), [THIRD_PARTY_ASSET_LICENSES.md](docs/THIRD_PARTY_ASSET_LICENSES.md), and [REBUILD_ASSET_SOURCE_AUDIT.md](docs/REBUILD_ASSET_SOURCE_AUDIT.md).

## Current rebuild status

The rebuild is being developed on **`anonymous-code-inspired-rebuild`**. The `master` branch is intentionally kept separate until the complete rebuild passes its release gates.

The repository currently contains the story blueprint, an original Chapter 01 production script, the character art bible, model/voice/asset manifests, and fail-closed regression tests. The actual lead VRM/GLB files have **not yet** been acquired, imported or approved. The final local model viewer, character animation system, full line-by-line TTS, and release ZIP still need implementation and testing. The older procedural browser prototype is legacy material and is not the intended product preview.

No release may be called finished, production-ready or fully offline until all ten stages have independent evidence, including an extracted-package Firefox `file://` test with networking disabled.
