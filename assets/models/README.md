# IDOL PINGUIN — 3D anime model assets

## Automatic VRoid anime models

`npm start` runs `tools/provision-assets.mjs`, downloads four VRM 0.x anime models and their preview thumbnails, validates the GLB/VRM container, and places them into ignored local `public/models`.

| Menu slot | Model | Official description |
|---|---|---|
| Shila | Hair sample (female) | Twin-tails, cat-ear hair, white dress |
| Realsifo | Sakurada Fumiriya | Ginger-haired boy, school uniform |
| Silvia | Sendagaya Shino | Dark-haired girl, navy school uniform |
| Handoko | Hair sample (male) | Messy dark hair, white hoodie |

All four are official VRoid Project (pixiv Inc.) sample models, VRM 0.x with humanoid rigs, published under CC0. The source pages and exact download/thumbnail URLs are recorded in `character-manifest.json`. A friendly credit to VRoid Project (pixiv Inc.) is retained in the asset metadata.

These are polished anime-style demo models, not final canon designs or custom likenesses of the named characters. Character-specific redesign and approval remain a separate art step.

## Actual skeletal animation

The Babylon.js menu reads each VRM humanoid bone through `babylon-vrm-loader` and applies non-cumulative local quaternion poses. The controller has a staggered loop of breathing/idle, wave, peace, cheer and dance. It animates available shoulders, upper/lower arms, hands, fingers, head, chest, hips and legs; optional bones are skipped safely. Available blink morphs are used where the model provides them.

The mascot is original code-built glTF 2.0. Its left and right flippers are independent nodes with their own transforms so the menu can animate the flaps separately from the body.

## Downloaded files and licensing

VRM model files and thumbnails are cached in ignored `public/models` and copied to ignored `dist/models`. They are not stored as large binaries in the Git branch. The custom mascot glTF is generated locally from `tools/build-penguin.mjs`.
