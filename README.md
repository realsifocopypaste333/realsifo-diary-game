# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The background is a real imported GLB campus environment. Five character cards are available, but the stage loads and renders only the avatar selected by the user. Clicking another card disposes the previous VRM before loading the next one, reducing GPU and simulation memory. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the five CC0 rigged VRM avatars, detailed campus architecture/trees, soundtrack and the included VRMA idle. The character now plays that sourced idle through Babylon.js 5.19's generic glTF animation loader, with VRMC humanoid rest-pose normalization, per-avatar rest-pose compensation and VRM 0.x coordinate conversion. Build checks validate the source map, non-T-pose upper-arm pose and seamless loop before the app is bundled. Provisioned models, environment, audio and animation assets are cached under `public/`.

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

## VTUBE VBOX Pro Motion Studio

The menu includes a live motion studio for the currently selected VRM: mapped head/neck/torso/arm/wrist pose offsets, available VRM facial blendshape controls, expression presets, looping performance presets, timeline keyframe recording/playback, browser-local save/load, and JSON import/export. The LOOKS editor adds outfit, hair, eye-material, accessory and other-material colour controls when those slots can be identified from the imported VRM, with Original, Stage Blue, Rose Idol, Midnight and Pearl palettes. Appearance profiles are saved separately for each character in this browser. The editor recolours existing material slots while retaining the source mesh geometry and textures; it does not pretend to swap garment geometry or add clothing that is not present in the model assets. Motion offsets are layered after the sourced VRMA idle and applied only to the selected avatar's real humanoid bones. The existing five-character roster remains selectable; the menu keeps one full VRM resident at a time for rendering memory.

## Main cast — one live 3D VTuber at a time

- Shila, Realsifo, Silvia, Handoko and Idol Penguin remain available as five bottom roster cards with their matching preview portraits. Only the selected VRM is imported into the live Babylon.js scene.
- Selecting another card releases the previous avatar's meshes, skeleton, materials, textures and spring-bone manager before the new model is loaded. Rapid card clicks are serialized so an obsolete load cannot leave a second avatar resident in the scene.
- The selected model is centered in a large front-facing waist-up frame. The actual rigged 3D model is shown, not a portrait or sprite. The camera stays fixed; the avatar does not spin around.
- The existing model and material art direction is retained. Only verified skin slots receive the beige-peach colour correction; eyes, lashes, hair and clothing are excluded.
- The previous procedural VTuber animation system has been removed. A sourced VRM idle from pixiv's ChatVRM project is loaded as a glTF animation group from `public/animations/idle_loop.vrma`, then retargeted onto the selected avatar's humanoid bones.
- The clip is glTF 2.0 / `VRMC_vrm_animation` 1.0: **10.375 seconds**, **250 samples**, **28 animation channels**, **22 mapped humanoid bones**, and **21 mapped bones with actual animation tracks**. It animates both shoulders, upper arms, lower arms and hands, plus spine, chest, upper chest, neck and legs. The mapped head bone is not animated; a separate source node named `head` is not the mapped humanoid head and must not be blindly retargeted. Source: [pixiv/ChatVRM](https://github.com/pixiv/ChatVRM/blob/main/public/idle_loop.vrma), MIT, Copyright (c) 2023 pixiv Inc.; see [the bundled notice](assets/animations/THIRD_PARTY_NOTICES.md).
- The runtime retains Babylon.js 5.19.0 and `babylon-vrm-loader` 2.0.0. Babylon's generic glTF loader samples the source animation, while `src/vrma-idle.js` normalizes the VRMC humanoid pose against the source rest rig and applies it using the destination avatar's captured rest rotations. VRM 0.x quaternion/translation coordinate conversion is applied explicitly; this is not a direct source-node-to-target-bone copy.
- Both upper arms are checked against an anti-T-pose threshold at the first frame. All rotation and hips-translation loop seams are checked before build. Spring-bone physics runs after the retargeted pose. The clip has no face tracks, so the runtime drives irregular blinks from each avatar's authored Blink blendshape. The five currently provisioned avatars have no directional gaze presets, so automatic eye glances are not active for this cast.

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
