# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The background is a real imported GLB campus environment. Five character cards are available, but the stage loads and renders only the avatar selected by the user. Clicking another card disposes the previous VRM before loading the next one, reducing GPU memory and animation work. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the five CC0 rigged VRM avatars, detailed campus architecture/trees and soundtrack. Four CC0 VRMA 1.0 performance clips are stored in the repository under `public/motions/vrma/`. Provisioned model and environment assets are cached under `public/` for later offline starts.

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
- Selecting another card releases the previous avatar's meshes, skeleton, materials, textures, spring-bone manager and motion driver before the new model is loaded. Rapid card clicks are serialized so an obsolete load cannot leave a second avatar resident in the scene.
- The selected model is centered in a large front-facing waist-up frame. The actual rigged 3D model is shown, not a portrait or sprite. The camera stays fixed; the avatar does not spin around.
- The existing model and material art direction is retained. Only verified skin slots receive the beige-peach colour correction; eyes, lashes, hair and clothing are excluded.
- The stage plays the relaxed Quaternius **VRMA 1.0 `Idle_Loop`** clip. Dance, cast and jump files remain archived in the repository but are not auto-played because their broad arm poses do not suit a natural half-body VTuber. The Babylon-native reader in `src/vrma.js` retargets the idle clip onto the selected VRM. A final arm-rest blend keeps elbows close to the sides while subtle breathing, weight shifts, brief low hand gestures, listening lean, talking nods, eye gaze and blinks provide motion.
- The VRMA clip files are stored under `public/motions/vrma/` as base64 text assets so they remain portable through the repository's GitHub content workflow. The browser decodes them locally before parsing; no animation service or Three.js code is required. Their source revision and CC0 terms are recorded in `public/motions/LICENSE-ANIMATIONS.txt`.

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
