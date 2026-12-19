# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The whole background is now a real imported GLB campus environment, and the five main-screen characters are loaded as full-size rigged 3D VRM models. The existing bottom character cards and their portraits are retained unchanged and select the matching live 3D characters. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the CC0 3D environment, five rigged VRM characters, detailed campus architecture/trees and soundtrack. All files are cached under `public/` for later offline starts.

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

## Main cast — five full-size rigged 3D anime characters

- Shila, Realsifo, Silvia and Handoko load their corresponding CC0 VRM files from the VRoid Project sample library. The original bottom character-card portraits remain unchanged.
- The main stage renders the actual humanoid skeleton meshes, not enlarged thumbnail images. Each character is uniformly scaled to the same 5 m stage height and positioned with deliberate spacing.
- The fifth character, Idol Penguin Girl, uses a rigged CC0 VRM female base with a custom smooth penguin hoodie costume attached to the head, chest, hip, arm and foot bones. The face and hair remain visible; the costume has a midnight hood, beak, eye patches, white belly, ice-blue scarf, flipper sleeves and orange boots.
- Selecting a bottom card highlights the matching 3D character on the stage.
- The camera remains fixed. The humanoid controller uses idle breathing, subtle body posture, authored wave/cheer gestures and blink morphs. It does not rotate the characters or make them look repeatedly from side to side.
- All five models are loaded from local files in `public/models/`; the source manifest and CC0 notices are retained.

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
