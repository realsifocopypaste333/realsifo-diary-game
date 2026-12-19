# IDOL PINGUIN — Babylon.js 3D Title Menu Demo

This is a new menu-only demo built specifically for the supplied IDOL PINGUIN title-screen reference. The menu scene is rendered by Babylon.js 5.19.0; it does not use Three.js or a starter-template game UI.

## Run locally

Requirements: Node.js 22+ and npm. The first start needs internet access to fetch the four public CC0 VRM preview avatars.

```bash
git clone -b demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game
npm install
npm start
```

Open http://127.0.0.1:8000/.

For a later start after assets have been downloaded:

```bash
npm start
```

## The 3D stage

- The Babylon.js scene builds the Komputek School facade, clock tower and clock face, windows, entrance, courtyard, planters, sakura trees, morning lighting, and animated falling sakura petals.
- Four public CC0 VRM 0.x preview avatars are downloaded and loaded into the 3D stage automatically at startup. Their models are from Polygonal-Mind's 100Avatars R1 collection and are verified as GLB containers before use.
- Idol Penguin is a separate original glTF 2.0 penguin mascot model generated locally by `tools/build-penguin.mjs`; it is not a humanoid VRM stand-in.
- The character models gently bob and turn in the menu stage. The bottom cards show local portrait thumbnails when the source provides a valid image.

**Character identity note:** the four CC0 avatars are generic preview bases, not approved final likenesses of Shila, Realsifo, Silvia or Handoko. The stage auto-loads real 3D geometry to make the menu demonstrable; final character appearance selection, customization and approval remain separate work.

## Original background music

The menu includes an original, looping instrumental title theme made with Web Audio API. It is a multi-layer arrangement with sustained chord pads, plucked arpeggios, bass, kick, snare, hi-hats, a melodic lead, reverb and master compression. The loop runs at 112 BPM.

Browsers may block audio autoplay until user interaction. The title theme starts automatically when the browser permits it; otherwise the first click or key press unlocks audio. Use the **♫ MUSIC** control in the bottom bar to mute or resume it.

## Menu controls

- Mouse or touch: select a menu item or character card.
- Left / Right arrows or Up / Down arrows: move the menu selection.
- Enter: confirm the highlighted item.
- Escape: return to the title menu.

This is intentionally a title-menu and 3D stage demo. The New Game, Continue, Chapter, Gallery, Settings, Credits and Exit controls currently provide demo feedback; the full story/save/gallery/settings pages are not implemented in this branch.
