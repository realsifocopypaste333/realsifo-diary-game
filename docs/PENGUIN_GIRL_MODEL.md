# Idol Penguin Girl — Runtime Model and Costume

## Current implementation

The main title-screen mascot is no longer an emoji or the former low-detail generated penguin animal. It loads a real humanoid VRM 0.x model from the CC0 VRoid Project sample:

- Source page: https://handy.moe/3d/base-female/
- Runtime file: `public/models/penguin-girl-base.vrm`
- Source licence: CC0 1.0 (VRoid Project / pixiv Inc.)
- Rig: VRM humanoid skeleton with head, chest, hips, arm and foot bones.

A custom penguin-idol outfit is attached to those skeleton bones in `src/main.js`. It uses smooth high-subdivision meshes and PBR materials: midnight penguin hood, visible anime face/hair, beak, eye patches, white belly panel, ice-blue scarf, flipper sleeves, snow skirt and orange boots. The costume follows the real humanoid rig; it is not a separate primitive penguin mascot.

## Visual acceptance requirements

- Anime girl's face and hair stay visible inside the penguin hood.
- The hood, belly, sleeves, scarf, skirt and boots remain smooth and detailed at the main-menu camera distance.
- The character must remain front-facing. No constant turning or spin.
- Idle animation should use breathing, blinking, a restrained wave and a small cheer gesture. It must not rotate the head side-to-side.
- The penguin girl must have the same stage height and correct visual scale as the four story characters.
- The card artwork remains unchanged; selecting the penguin card highlights the live 3D penguin girl.

## Future art upgrade

The current model is a rigged CC0 VRoid female base with an authored 3D costume overlay. A bespoke, fully integrated anime penguin-girl GLB can replace this base later if it meets the same standard, carries clear asset provenance and licence evidence, and includes a verified humanoid rig and idle/action clips.

Potential art reference only: [Cozy Penguin Hoodie Daydream — Meshy community model](https://www.meshy.ai/posts/cozy-penguin-hoodie-daydream-01a22b43-3fe2-77f6-b770-f59a8a9fc341). Its public listing describes a light-blue penguin onesie worn by an anime character and displays CC0 metadata, but a downloadable rigged GLB has not been independently obtained or verified for this repository. It is not part of the current runtime.

## Verification

The CI checks that the mascot model is a real VRM with a humanoid skeleton and substantial mesh geometry, the penguin costume is attached to the mascot rig in the main scene, the former generated animal mesh is absent, and the camera/model controller do not spin or yaw the character.
