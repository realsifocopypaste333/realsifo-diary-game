# IDOL PINGUIN — Babylon.js 3D Anime Title Menu

An original menu-only demo built for the supplied IDOL PINGUIN reference. The scene uses Babylon.js 5.19.0 and the VRM 0.x humanoid loader. It does not use Three.js or a starter-template UI.

## Run locally

Requirements: Node.js 22+ and npm. The first start downloads four CC0 VRoid anime models from handy.moe and generates the local penguin glTF.

```bash
git clone -b demo-sifo-diary-game https://github.com/realsifocopypaste333/realsifo-diary-game.git
cd realsifo-diary-game
npm install
npm start
```

Open http://127.0.0.1:8000/.

After the assets have been downloaded, `npm start` reuses the local models and rebuilds the menu.

## Anime 3D cast and character motion

The demo automatically provisions four real rigged VRM 0.x anime preview models from VRoid Project (pixiv Inc.), distributed under CC0:
- Shila — Hair sample (female), twin tails and cat-ear hairstyle.
- Realsifo — Sakurada Fumiriya, school-uniform boy.
- Silvia — Sendagaya Shino, school-uniform girl.
- Handoko — Hair sample (male), dark hair and hoodie.

The model files, thumbnails, source pages and licence labels are listed in `assets/models/character-manifest.json`. Their CC0 licence permits commercial use, modification and redistribution. The four preview models are not presented as final canon likenesses; the game's final character designs can be customized and approved separately.

The Babylon.js stage animates the actual VRM humanoid skeletons—not just their root objects—with a looping five-part choreography:
- Idle breathing, head look and subtle body sway.
- Wave with shoulder, elbow, wrist and finger motion.
- Peace pose with a raised hand and finger articulation.
- Cheer with both arms raised.
- Dance with alternating arm, hip and leg movements.

The status label on each character card shows the current animation. Optional bones and face-blink morphs are used only when the loaded VRM has them.

Idol Penguin is a separate original glTF 2.0 mascot. Its two flippers are independent nodes and flap in the live Babylon.js stage.

## Campus scene

The original Babylon.js scene builds the Komputek School facade, clock tower and clock face, windows, entrance, courtyard, planters, sakura trees, morning lighting and animated falling petals.

## Original background music

The menu includes an original looping instrumental theme made with Web Audio API: sustained chord pads, plucked arpeggios, bass, kick, snare, hi-hats, melodic lead, reverb and master compression at 112 BPM.

Browsers may block autoplay until user interaction. The theme starts automatically where permitted; otherwise the first click or key press unlocks it. The **♫ MUSIC** control in the bottom bar mutes or resumes it.

## External animation research

The code uses direct humanoid-bone choreography for these five menu actions. Useful CC0 source libraries for a future larger motion-capture pass include Quaternius Universal Animation Library (120+ universal-rig clips) and Universal Animation Library 2 (130+ clips). Those packs are source motion libraries requiring retargeting to the VRM skeleton before use; the repository does not claim their raw clips are already integrated.

Mixamo is another large royalty-free humanoid motion source for personal, commercial and game projects, but downloading and retargeting those clips is a separate asset pipeline.

## Menu controls and scope

- Mouse/touch: select a menu item or character card.
- Arrow keys: move menu selection.
- Enter: confirm.
- Escape: return to the title menu.

This remains a title-menu and 3D stage demo. New Game, Continue, Chapter, Gallery, Settings, Credits and Exit currently provide menu feedback; story gameplay, saves, gallery and settings screens are outside this branch.
