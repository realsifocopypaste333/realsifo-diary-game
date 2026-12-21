# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The background is a real imported GLB campus environment. Five character cards are available, but the stage loads and renders only the avatar selected by the user. Clicking another card disposes the previous VRM before loading the next one, reducing GPU and simulation memory. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the five CC0 rigged VRM avatars, the detailed campus architecture/trees and soundtrack. The old procedural character-animation code has been removed. A sourced VRMA idle clip is now included and validated during the build, then copied into `dist/animations/`; it is **not played yet** because the current Babylon.js 5.19 / `babylon-vrm-loader` 2.0 runtime cannot load VRMA. See [the VTuber animation pipeline](docs/VTUBER_ANIMATION_PIPELINE.md) for the verified asset and the runtime migration plan. Provisioned models, environment, audio and animation assets are cached under `public/`.

```bash
git clone -b demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game
npm install
npm start
```

Open http://127.0.0.1:8000/.

## Grand 3D Komputek campus

The former small 165-mesh campus and classroom diorama have been removed from the runtime. The background is now a wide 180 m × 150 m campus environment assembled from separate detailed, textured GLB buildings and landscape assets:

- Japanese School Building — 19,496 triangles, realistic PBR textures, three-storey school with a central clock tower.
- Modern University Building — 19,342 triangles, textured multi-storey university wing.
- College Building — 19,164 triangles, red-brick academic hall with arched windows, portico and clock tower.
- Red Brick Schoolhouse — 19,062 triangles, separate school building for the secondary faculty zone.
- Japanese Maple Tree — 18,806 triangles, reused as full 3D campus landscaping.

The buildings are uniformly scaled from their source model bounds to campus-sized architecture. The campus has separate roads, entrance plaza, pedestrian spine, courtyards, lawn, tree rows and soft shadows. The GLBs retain their original embedded PBR textures; they are not converted to primitive boxes or low-poly substitutes.

All five new campus/environment sources are CC0 1.0. Their exact URLs, source pages and triangle thresholds are recorded in `assets/environment/campus-assets.json`, and the downloaded assets are cached under `public/environment/`.

## Main cast — one live 3D VTuber at a time

- Shila, Realsifo, Silvia, Handoko and Idol Penguin remain available as five bottom roster cards with their matching preview portraits. Only the selected VRM is imported into the live Babylon.js scene.
- Selecting another card releases the previous avatar's meshes, skeleton, materials, textures and spring-bone manager before the new model is loaded. Rapid card clicks are serialized so an obsolete load cannot leave a second avatar resident in the scene.
- The selected model is centered in a large front-facing waist-up frame. The actual rigged 3D model is shown, not a portrait or sprite. The camera stays fixed; the avatar does not spin around.
- The existing model and material art direction is retained. Only verified skin slots receive the beige-peach colour correction; eyes, lashes, hair and clothing are excluded.
- The previous procedural VTuber animation system has been removed. A real VRM animation source from pixiv's archived ChatVRM project is now staged at `assets/animations/idle_loop.vrma`; the asset is copied into `public/animations/` and `dist/animations/` and checked by `npm run check:animations`.
- The clip is glTF 2.0 / `VRMC_vrm_animation` 1.0: **10.375 seconds**, **250 samples**, **28 animation channels**, **22 mapped humanoid bones**, and **21 mapped bones with actual animation tracks**. It animates both shoulders, upper arms, lower arms and hands, plus spine, chest, upper chest, neck and legs. The mapped head bone is not animated; a separate source node named `head` is not the mapped humanoid head and must not be blindly retargeted. Source: [pixiv/ChatVRM](https://github.com/pixiv/ChatVRM/blob/main/public/idle_loop.vrma), MIT, Copyright (c) 2023 pixiv Inc.; see [the bundled notice](assets/animations/THIRD_PARTY_NOTICES.md).
- **Playback is not enabled yet.** The live app still uses Babylon.js 5.19.0 and `babylon-vrm-loader` 2.0.0, which do not provide the required VRMA playback/retargeting path. The next runtime change must migrate to a VRMA-capable Babylon.js stack and verify the actual pose on every VRM; the clip must not be applied directly to the old rig or “fixed” with guessed Euler offsets.
- This idle clip has no facial-expression or look-at tracks, so blink and gaze need separate, independently tested systems. Loop continuity, arm clearance and spring-bone interaction also need visual acceptance tests before the idle is enabled.

## Background music — upbeat real audio file

The previous oscillator-generated placeholder was removed. The demo now downloads **Berry Soda Loading (PM-50)**, a seamless-loop OGG track from Purple Maple's anime game BGM library. It is a brighter Visual Novel Daily track at 120 BPM in G major, marked dialogue-friendly; the track-level metadata marks it CC0 1.0 and it is mastered around -16 LUFS. The music is AI-assisted (ACE-Step 1.5), curated and released by Purple Maple (AI王紫楓).

The local OGG is stored in `public/audio/berry-soda-loading-loop.ogg`. The audio control starts, pauses/mutes and resumes the actual music file. Browsers may block autoplay until the first click or key press; this is handled automatically. Track source and credits are retained in `public/audio/MUSIC-CREDITS.txt`.

## Controls

- Mouse/touch: select a menu item or character card.
- Arrow keys: move menu selection.
- Enter: confirm.
- Escape: return to title menu.
- **♫ KOMPUTEK THEME**: mute or resume the soundtrack.

This remains a title-menu and 3D stage demo. New Game, Continue, Chapter, Gallery, Settings, Credits and Exit show demo feedback; the story gameplay and save/gallery/settings pages are outside this branch.
