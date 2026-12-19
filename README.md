# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The background is a real imported GLB campus environment. Five rigged 3D VRM characters are shown together in one front-facing half-body lineup on the main stage. The five bottom cards use portraits matching their corresponding VRM models and highlight the selected character without hiding the rest of the cast. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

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

## Main cast — five simultaneous half-body 3D anime characters

- Shila, Realsifo, Silvia and Handoko load their corresponding CC0 VRM files from the VRoid Project sample library. All four are rendered on the main stage at the same time as Idol Penguin Girl; Realsifo has a dedicated position between Shila and Silvia and is not hidden when another roster card is selected.
- The main stage uses a front-facing 3+2 group portrait, not a five-person single row that would force the camera to zoom out. Each row is spaced using measured shoulder/head silhouettes. The three rear-row characters are clipped exactly at their waist with a Babylon world clip plane; the two front-row characters are framed from their waist to head by a two-axis camera fit. Their arm-span bind pose is never used as the layout width. The same layout is recomputed when the screen is resized.
- The fifth character, Idol Penguin Girl, uses the CC0 Darkness anime-girl VRM: a silver-haired, pink-eyed girl in a black frock coat. It replaces both previous mascot candidates, Victoria Rubin and Vita. Her face and original outfit remain visible; small monochrome penguin jewelry and wing-shaped hairpins provide the mascot identity without an animal hood, beak or bulky costume. Her card uses Darkness's matching official preview image. Darkness is a feminine anime VTuber model, not an animal penguin.
- The camera is fixed on the VRM 0.x front side (-Z), with no automatic orbit or turning. Base body motion comes from two Quaternius Universal Animation Library clips (CC0): `Idle_Loop` and `Idle_Talking_Loop`, retargeted from source-rest-relative quaternion tracks to each VRM humanoid rig. Greetings do not use the generic broad `Interact` clip. An original event-driven choreography provides a compact inner-facing wave with small wrist beats and a natural settle; a separate listening state gives a slight forward lean and two acknowledgement nods; talking adds irregular nods and restrained chest-level hand beats; delight moves bent arms toward the chest instead of overhead. Each avatar uses an independent 42-second phase-shifted timeline and 0.68-second quaternion crossfades. Layered inhale/hold breathing, asymmetric weight shifts, post-gesture settling, eased pointer gaze, spontaneous glances, irregular blinks, subtle facial expressions and VRM spring-bone simulation run after the body pose. The five characters do not gesture or blink in sync.
- The original VRM texture maps are preserved. The actual VRM metadata was audited and confirms the skin slots are `Face_00_SKIN` and `Body_00_SKIN` (not generic mesh-name guesses). Only those explicit slots receive a stronger warm beige-peach albedo/shade correction; face accessories, lashes, eyebrows, eyes, hair and clothing are excluded. Colour maps remain sRGB, normal maps linear, and anisotropic filtering is retained. Native MToon materials use deeper controlled cel shadows and fine ink outlines. White bloom is disabled and the ambient/key contribution lowered so faces no longer render as chalk-white. The exact animation source and CC0 terms are bundled in `public/motions/LICENSE-ANIMATIONS.txt`.
- All five models and their individual matching portraits are provisioned under `public/models/`; the Quaternius motion GLB and its CC0 license are bundled under `public/motions/`, and all source URLs and license notices remain recorded in the character manifest.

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
