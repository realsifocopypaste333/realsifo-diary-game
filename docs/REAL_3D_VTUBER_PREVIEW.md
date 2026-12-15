# ZERO TRACE — Real 3D VTuber Model Preview

**This page replaces the old primitive/procedural character preview.** The intended showcase is a real 3D model viewer, not a flat catalogue screenshot or a set of placeholder meshes.

## 1. Primary four-character model pack under evaluation

**Cyber-Fantasy 3D Avatar Pack #1 — LBG Studios / sdesharches**

Source: https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1

The source page advertises four distinct humanoid VRM and GLB models:
- Nova Valkyrie — 155 bones, approximately 27,600 triangles.
- Kael Ronin — 129 bones, approximately 38,200 triangles.
- Lyra Archmage — 162 bones, approximately 31,900 triangles.
- Shade Demon — 149 bones, approximately 36,800 triangles.

The pack advertises 15 facial expressions, lip-sync-ready face shapes and SpringBones. The source page states CC0 1.0, commercial game use, and optional attribution to LBG Studios. The listed archive is approximately 55 MB.

**Status: candidate, not yet approved or integrated.** The exact archive, each model file, embedded VRM metadata, textures, model hashes, expression names and animation data must be acquired and reviewed. The fantasy/cyber accessories are not automatically suitable for a campus cyber-thriller. The team must inspect every model, remove unsuitable weapons/halos/wings/horns where needed, and create coherent original campus/cyber outfits. Do not map these four models to the named cast just by their colour or names.

## 2. Separate 3D penguin mascot

**King Penguin GLB — vinish.dev**

Interactive 3D preview and download: https://vinish.dev/free-3d-models/penguins

The page provides a live 3D viewer that can be rotated and zoomed. The King Penguin is listed at 27,672 triangles, approximately 1.2 MB, and includes Idle, Walk, Call, Flap, Slide and Swim animations.

**License:** CC BY 4.0. Required credit:

> “King Penguin” by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0.

If modified, the release must state the actual changes (for example: recoloured, fitted with an original campaign scarf/cape and emblem). The model remains a separate penguin species model, never a humanoid avatar.

**Status: candidate, not yet approved or integrated.** Verify the downloaded GLB, its embedded copyright field, animation names, file hash, material appearance and the required credit before packaging.

## 3. Genuine interactive VRM previews for comparison

These pages expose actual rigged 3D models and on-page model controls; they are useful to inspect real model behaviour rather than relying on screenshots:

| Model | Actual 3D preview | Published technical information |
|---|---|---|
| Massi #1589 | https://broadside2037.com/vrchat-avatars/anime-blue-hair-massi-1589 | VRM 0.x, 9,790 triangles, 17 face expressions, CC0 |
| Kedar #6332 | https://broadside2037.com/free-vrchat-avatars/anime-cap-kedar-6332 | VRM 0.x, 9,427 triangles, 17 face expressions, CC0 |
| Freya #4711 | https://broadside2037.com/vrchat-avatars/anime-blue-hair-freya-4711 | VRM 0.x, 9,101 triangles, 17 face expressions, CC0 |
| Maelle #3494 | https://broadside2037.com/vrchat-avatars/anime-blue-hair-maelle-3494 | VRM 0.x, 9,101 triangles, 17 face expressions, CC0 |

These are **interactive preview references only**, not approved ZERO TRACE cast members. Their lower polygon budgets and existing styling must be compared against the higher-detail four-avatar LBG pack before any model decision. Do not use several near-identical blue-hair/hoodie variants as the cast.

## 4. Required replacement preview inside this repository

The project showcase and eventual offline preview must use real local model files from the candidate or commissioned sources, with a matching hash and license record. The final preview page must provide:

- Full-body model orbit, rotate and zoom; front, side and rear inspection.
- Face close-up with expression controls and visible blendshape names.
- Available idle, listening, talking and gesture animation playback.
- Stable character labels, approved character IDs, consistent lighting and scene scale.
- Local model files, local scripts and local dependencies only. No CDN or remote fetch at runtime.
- A truthful status for every model: candidate, imported, reviewed, or approved.

**A generated concept render or a live third-party viewer link is not a substitute for importing the exact model into the project.** The public preview may show only models that have been acquired, hashed, permission-checked and visually reviewed. Until that gate passes, use the links above as source previews and keep the project cast status pending.

## 5. Prohibited preview shortcuts

- No sphere-and-cone humanoids, primitive mesh stand-ins, random VRM selections or anonymous catalogue thumbnails as hero characters.
- No claim that a model is part of the game merely because a source page displays it.
- No NC/ND or unclear redistribution assets in a distributable build.
- No model is marked approved until source, creator, exact license, redistribution/modification permissions, source and approved SHA-256, rig, materials, expressions, animations and cross-scene review all pass.


## 2026-12-16 — three-stage preview correction

The offline preview's earlier Firefox run confirmed that all four local VRMs loaded, but the screenshots showed a source T-pose and uneven highlight levels. The preview was corrected and verified without changing any model binary.

1. **Humanoid presentation pose:** use the pinned three-vrm 3.6.1 normalized human-bone rig to lower both arms into a relaxed editorial pose. The runtime checks raw shoulder-to-hand world positions on each side and reverses the side sign if the source's coordinate convention differs. This is a viewer-only pose; the original VRM bytes and their SHA-256 hashes remain unchanged.
2. **Studio and camera:** use a transparent WebGL clear so the CSS stage backdrop is visible, rebalance warm key/cool fill/violet rim lighting, reduce floor reflections, and fit the camera from each model's bounding box. Face close-up targets the actual head bone instead of a fixed world coordinate.
3. **Regression and visual QA:** Firefox offline tests now check both arm-drop measurements, full-body frame fit, all four facial expression rigs, and full-body plus face screenshots. The runner still rejects remote requests and browser console errors.

**Important boundary:** this improves the presentation of the four acquired LBG candidate models. It does not approve them as the canonical ZERO TRACE cast and does not redesign their fantasy accessories into the campus wardrobe. That work still requires per-model appearance review and an approved, source-preserving customization/export.


**Verified Firefox evidence:** all four models loaded with 0.457–0.532 m shoulder-to-hand drops on both sides and an 86.2% full-body frame height. Four full-body and four face close-up screenshots were captured in the successful offline run. See [the three-stage correction record](PREVIEW_QUALITY_FIX_3_STAGES.md) and [workflow evidence](https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49677594397).
