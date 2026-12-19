# IDOL PINGUIN — Full-screen Babylon.js Anime Campus Demo

An original 3D title-screen demo based on the supplied IDOL PINGUIN reference. The whole background is now a real imported GLB campus environment, and the main-screen cast reuses the exact same portrait images already shown in the bottom character cards. The former low-detail VRM and generated penguin meshes are no longer rendered. The project uses Babylon.js 5.19.0 — not Three.js and not a flat image of a 3D scene.

> **MANDATORY: LOW-POLY IS STRICTLY PROHIBITED.** Every character, campus structure, classroom, plant, furniture item, prop, prototype and final asset must meet the detailed 3D art-quality standard. Anime styling, cel shading and ink outlines are allowed only on suitably detailed models; low-detail or faceted geometry is not. See [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md). This rule applies to every branch, including `master`.

## Run locally

Requirements: Node.js 22+ and npm. First start needs internet to provision the CC0 3D environment, shared character portraits and soundtrack. All files are cached under `public/` for later offline starts.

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
- Babylon.js applies native CellMaterial multi-band cel shading, dark ink outlines, cinematic light/fog, bloom and drifting sakura petals to give the full 3D scene an anime-game look.
- The environment contains imported animation clips where the source asset provides them; foliage also receives a subtle wind sway.

Both environment models are CC0 1.0 and are downloaded to `public/environment/` automatically. 3DAssets.dev reports its 46-model pack as AI-assisted CC0 geometry; the Mint anime classroom is also CC0 1.0.

## Main cast — exact same portraits as the cards

The main screen and the five bottom cards deliberately share one image file per character:
- Shila, Realsifo, Silvia and Handoko each use the same official portrait image in the card and the large main-screen display. The asset provisioner downloads each portrait once and both UI locations read that same local file.
- Idol Penguin uses the same penguin symbol in its card and in the main cast display.
- Selecting a character card highlights the corresponding main-screen portrait.
- The camera is locked in place; the menu has no orbiting camera or spinning character showcase. Character portraits enter in sequence, then use a restrained breathing/bobbing idle motion, with soft light and sakura movement in the background.
- The penguin symbol is still a temporary placeholder. The requested detailed anime penguin-girl GLB has not been integrated yet; it must be a properly detailed, preferably rigged model and must pass the project's strict no-low-poly art standard.
- The previous low-detail VRM avatar meshes and generated low-detail penguin mesh are no longer loaded or rendered. The app must not substitute another avatar or a different illustration.
- The 3D background remains the detailed imported campus and classroom environment; the character cast is not rebuilt from primitive geometry.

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
