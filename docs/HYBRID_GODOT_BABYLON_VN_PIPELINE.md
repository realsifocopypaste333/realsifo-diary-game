# IDOL PINGUIN — Hybrid 3D Visual Novel Pipeline (demo2)

## Decision

The `demo2` branch preserves the existing IDOL PINGUIN story, English adaptation, Indonesian source, chapter structure, five locked VRM demo avatars, and direct-browser Piper TTS. It introduces a **hybrid authoring pipeline**, not multiple competing runtime engines.

- **Babylon.js remains the only runtime renderer and game engine in the browser.**
- **Godot is an optional authoring tool** for blockouts, scene layout, camera/shot planning, and editor-assisted level design. Godot is not embedded in or shipped with the browser game.
- **Blender is the character and animation production tool** for modeling, rigging, retargeting, and animation review.
- **VRM remains the approved runtime character format** for the existing locked avatar pipeline. Any new interchange format must be tested and approved before changing the avatar loader.
- **Piper TTS remains local browser-side ONNX inference** with the existing model, phonemizer, WASM, speaker mapping, and controls.

This keeps the current browser-first product requirement while adding richer content-authoring tools.

## Runtime architecture

```text
Godot Editor (optional authoring) ─┐
                                  ├─> reviewed/exported scene data + assets
Blender (models, rigs, animation) ┘
                                            |
                                            v
                                  Babylon.js browser runtime
                                  - one canvas and render loop
                                  - VRM avatar loading
                                  - character motion and expressions
                                  - cinematic camera and 3D stages
                                  - dialogue, choices, save/load
                                  - local Piper neural TTS
                                            |
                                            v
                                  Chrome / Firefox browser
```

Godot must never start a second runtime renderer inside the page. Do not embed a Godot HTML5 build alongside Babylon.js for the same game scene. Do not add Flax or O3DE to the browser runtime. A future engine migration requires a separate, measured compatibility decision and must not silently replace Babylon.js.

## Authoring and interchange rules

1. Keep authoring projects separate from shipped runtime assets.
2. Use Blender as the source of truth for character meshes, armatures, skin weights, facial shapes, and authored animation.
3. Export character updates to the existing VRM pipeline only after checking skeleton, humanoid mapping, materials, expressions, license, and visual identity.
4. Use Godot for optional scene blockouts and layout experiments. Export only interoperable data/assets; do not assume Godot scene files can be loaded by Babylon.js.
5. Prefer documented, versioned interchange such as glTF 2.0 for static environment assets and supported animation data. Verify materials, coordinate conventions, scale, transforms, cameras, and animation clips in Babylon.js before acceptance.
6. Keep dialogue, branching, story flags, and save data engine-independent in the existing TypeScript/data layer. Godot must not become the source of truth for story content.
7. Keep all browser runtime assets local and offline-capable. No CDN, hosted TTS, remote model fallback, or required editor download at runtime.
8. Keep the existing exact avatar manifest and asset provenance. Do not replace any of the five current demo avatars as part of this pipeline setup.

## Visual-novel production scope

The game remains a story-first 3D anime visual novel, not an action RPG. The production system should support:

- staged 3D dialogue scenes with expressive VRM characters;
- rig-aware idle, listening, talking, gaze, gesture, and reaction animation;
- controlled cinematic camera cuts and shot composition;
- scene transitions, lighting cues, and environment dressing;
- branching dialogue, choices, backlog, save/continue, and accessibility settings;
- synchronized subtitles, character expressions, and locally generated Piper speech.

The original story is locked for this technical pipeline task. Do not rewrite, reorder, shorten, or replace story pages, dialogue, character roles, choices, or endings. In particular, do not promote a supporting character to protagonist or change the established cast hierarchy.

## Implementation phases

### Phase 0 — Protect and baseline
- Create this work on `demo2`, based on `demo-test`.
- Verify story source files and hashes remain unchanged.
- Verify the five VRM manifest entries and Piper runtime checks remain intact.
- Record the existing Babylon.js build and browser test baseline.

### Phase 1 — Interchange proof
- Create one non-destructive Godot blockout of an existing story location.
- Export one small environment test asset through a documented interchange path.
- Import it into a separate Babylon.js test scene.
- Compare scale, orientation, materials, lighting, camera framing, and performance.
- Do not replace the playable scene until the test passes.

### Phase 2 — Character/animation proof
- Use a copy of one existing approved VRM for Blender animation tests.
- Verify skeleton integrity, facial morph targets, gaze, retargeting, clip blending, and export round-trip.
- Test the result in Babylon.js with the current VRM loader.
- Do not modify the canonical five avatar files or their manifest hashes.

### Phase 3 — Visual-novel vertical slice
- Build one test conversation using the unchanged story text.
- Demonstrate idle/listening/talking/reaction transitions, camera direction, subtitles, and Piper playback.
- Verify save/continue and branching remain deterministic.
- Run on supported desktop browsers with local assets and no CDN.

### Phase 4 — Acceptance before adoption
Adopt any authoring workflow only if:
- the browser remains Babylon.js-only;
- the game still launches directly in Chrome and Firefox;
- all five existing VRM models load without identity or rig regressions;
- Piper preflight and actual speech playback pass;
- story files, character roles, choices, and endings remain unchanged;
- no new editor dependency is required by players;
- performance and memory remain within the existing demo budget.

## Non-goals

- No migration to O3DE, Flax, Godot runtime, or another browser engine.
- No second renderer or duplicate game loop.
- No story rewrite or protagonist/cast changes.
- No replacement of VRM with primitive or placeholder characters.
- No claim of completed integration until the prototype has been built and tested in an actual browser.

## Current status

This document defines the approved direction and acceptance gates. It does not claim that the Godot-to-Babylon.js interchange prototype, Blender animation round-trip, or browser performance validation has already been implemented.