# Full 3D environment, character and soundtrack assets

All assets are provisioned by `npm start` into ignored `public/` directories, checked for their real file signatures, then copied into `dist/`.

## 3D campus

1. **Japanese School and City Street — 3DAssets.dev**
   - Source: https://3dassets.dev/packs/japanese-school-and-city-street
   - Starter GLB: https://cdn.3dassets.dev/assets/30098/v1/model.glb
   - Licence: CC0 1.0 Universal.
   - Published scene: 165 meshes, 56,088 triangles, 12 materials, three textures.
   - AI-assisted geometry is disclosed by the publisher.
2. **Anime School Classroom — Mint**
   - Source: https://mint.gg/free-3d-models/anime-school-classroom
   - GLB: https://cdn.mint.gg/owned-artifacts/50d73ac3d53def35588dfccb78251099e5034cd4bd5f8917cea062d9a79fe0f8
   - Licence: CC0 1.0 Universal.
   - Stylized cutaway classroom diorama with desks, blackboard, teacher desk and windows.

The entire imported environment is drawn by Babylon.js as GLB meshes. It is not a set of procedural cuboids. The runtime converts the non-transparent imported materials to Babylon.js CellMaterial with up to five lighting bands, preserving base-color textures, and adds dark ink outlines, soft fog, glow, a neon character dais and sakura particles.

## VRM cast

Four CC0 VRoid Project (pixiv Inc.) VRM 0.x preview characters are listed in `character-manifest.json`. They load into the full-size 3D stage and receive direct humanoid-bone animations. The preview models are not the final character likenesses.

## Idol Penguin

`tools/build-penguin.mjs` creates the original GLB 2.0 penguin mascot. Its left and right flippers are separate glTF nodes so the runtime can animate the flapping motion.

## Music

- Track: **Afterschool Sunbeam (PM-19)**, Purple Maple (AI王紫楓).
- Source: https://bgm.ai-purplemaple.com/
- Dataset: https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm
- Local file: `public/audio/afterschool-sunbeam-loop.ogg`.
- Track-level licence: CC0 1.0 Universal (as declared in the dataset metadata for PM-19).
- Loop body: OGG, looped in the browser from a local copy; mastered around -16 LUFS.
- Provenance: generated with ACE-Step 1.5, curated, loop-engineered and mastered by Purple Maple. Full source/licensing notes are saved in `public/audio/MUSIC-CREDITS.txt`.

Downloaded GLB, VRM and OGG assets are cached locally and are not committed as large binary files to this branch.
