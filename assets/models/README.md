# Detailed 3D assets — VRM cast, campus and soundtrack

Large binary assets are provisioned by npm run assets into ignored public/ directories, validated, then copied into dist/. Their exact sources and licenses are recorded in the manifests.

## Real 3D VTuber avatars

Five main-stage characters load as VRM 0.x humanoid avatars:
- Shila — VRoid Project female sample.
- Realsifo — VRoid Project Sakurada Fumiriya sample.
- Silvia — VRoid Project Sendagaya Shino sample.
- Handoko — VRoid Project male sample.
- Idol Penguin — VRoid Project female base with a smooth custom 3D penguin outfit attached to the avatar's humanoid bones.

These are actual skinned 3D meshes. The provisioner and CI verify VRM metadata, mapped humanoid bones, full-body skin joints, vertex weights and an authored Blink facial blendshape. The Babylon runtime updates the VRM manager and animates real bones; blinks and optional smiles use the model's facial blendshapes. The front-facing title camera does not orbit or turn the cast.

The VRoid sources are CC0 1.0 sample/preview avatars, not bespoke final character likenesses. The penguin girl is a humanoid anime avatar wearing an authored 3D penguin costume, rather than a standalone penguin creature. The original portrait artwork remains on the bottom cards, separate from the 3D stage models.

This demo has bone-driven idle, wave and cheer motion. It does not yet implement webcam face capture, microphone lip-sync, VMC/OSC tracking input or a desktop VTuber tracking app.

## Grand campus

The campus is assembled from separate detailed textured CC0 1.0 building and landscape GLB assets listed in assets/environment/campus-assets.json:
- Japanese school building.
- Modern university building.
- College building.
- Red brick schoolhouse.
- Japanese maple tree.

The Babylon scene places these authored GLB assets across a broad 180 m × 150 m campus with roads, entrance plaza, pedestrian spine, courtyards, crosswalks, planted borders and shadows. Source PBR materials and embedded textures are retained. The former small campus diorama and classroom fallback are not used.

## Music

- Track: **Berry Soda Loading (PM-50)**, Purple Maple.
- Source: https://bgm.ai-purplemaple.com/
- Dataset: https://huggingface.co/datasets/AI-Purple-maple/purplemaple-anime-game-bgm
- Local file: public/audio/berry-soda-loading-loop.ogg.
- Track-level license: CC0 1.0 Universal (per track metadata).
- Credits and provenance: public/audio/MUSIC-CREDITS.txt.

## Local setup

Run npm install, then npm start. The asset provisioner downloads and verifies the CC0 runtime assets before the Babylon.js bundle and local server start. No paid asset-generation account or external generation-service connection is used.
