# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The whole background is now a real imported GLB campus environment, and the animated VRM cast is placed at full size in the foreground. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the CC0 3D environment, character models and soundtrack. All files are cached under `public/` for later offline starts.

```bash
git clone -b demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game
npm install
npm start
```

Open http://127.0.0.1:8000/.

## Full 3D anime campus

- The stage imports the complete **Japanese School and City Street** scene from 3DAssets.dev: 165 meshes, 56k triangles, gate, school blocks, classrooms, covered walkways, fences, courtyard, bikes, cherry trees, vending machine and street. The scene has a true GLB model hierarchy — it is not rebuilt from primitive boxes.
- A separate stylized **Anime School Classroom** GLB from Mint is added as a cutaway classroom diorama.
- Babylon.js applies native CellMaterial multi-band cel shading, dark ink outlines, cinematic light/fog, bloom, a circular character stage and drifting sakura petals to give the full 3D scene an anime-game look.
- The environment contains imported animation clips where the source asset provides them; foliage also receives a subtle wind sway.

Both environment models are CC0 1.0 and are downloaded to `public/environment/` automatically. 3DAssets.dev reports its 46-model pack as AI-assisted CC0 geometry; the Mint anime classroom is also CC0 1.0.

## Full-size 3D character cast

Five 3D characters are loaded into the foreground stage automatically:
- Shila — VRoid Project CC0 female sample.
- Realsifo — VRoid Project CC0 male sample.
- Silvia — VRoid Project CC0 female sample.
- Handoko — VRoid Project CC0 male sample.
- Idol Penguin — original glTF mascot with independently animated left/right flippers.

The four rigged VRM models are CC0 VRoid Project (pixiv Inc.) sample assets. They are preview bases, not final approved likenesses for the named story characters.

The Babylon.js humanoid controller drives actual skeleton bones through a staggered loop of breathing/idle, wave, peace, cheer and dance. It animates available shoulders, arms, wrists, fingers, head, chest, hips and legs. Character models occupy the main screen; the bottom cards are selectors/portraits only.

## Background music — real audio file

The previous oscillator-generated placeholder was removed. The demo now downloads **Afterschool Sunbeam (PM-19)**, a seamless-loop OGG track from Purple Maple's anime game BGM library. The track-level metadata marks this track CC0 1.0; it is loop-engineered and mastered around -16 LUFS. The music is AI-assisted (ACE-Step 1.5), curated and released by Purple Maple (AI王紫楓).

The local OGG is stored in `public/audio/afterschool-sunbeam-loop.ogg`. The audio control starts, pauses/mutes and resumes the actual music file. Browsers may block autoplay until the first click or key press; this is handled automatically. Track source and credits are retained in `public/audio/MUSIC-CREDITS.txt`.

## Controls

- Mouse/touch: select a menu item or character card.
- Arrow keys: move menu selection.
- Enter: confirm.
- Escape: return to title menu.
- **♫ AFTERSCHOOL BGM**: mute or resume the soundtrack.

This remains a title-menu and 3D stage demo. New Game, Continue, Chapter, Gallery, Settings, Credits and Exit show demo feedback; the story gameplay and save/gallery/settings pages are outside this branch.
