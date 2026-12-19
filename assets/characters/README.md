# Real 3D VTuber cast

The five main-stage characters are imported as **real VRM 0.x humanoid 3D avatars**. They are not enlarged portraits, flat sprites, or image billboards.

## What the runtime requires

The asset provisioner rejects a model unless it contains:
- VRM 0.x avatar metadata and a glTF skin.
- Mapped humanoid bones for hips, spine, head, both upper arms and both upper legs.
- Vertex-weighted geometry (JOINTS_0 and WEIGHTS_0) that deforms with the skeleton.
- At least one authored Blink facial blendshape.

Babylon.js loads the .vrm meshes through babylon-vrm-loader. The runtime advances the VRM manager and drives the avatar's actual humanoid bones. Idle breathing, greeting waves and cheering are skeleton poses. Blinks and smiles use the VRM's facial blendshapes when those expressions are provided by the model. The camera and faces remain front-facing; no automatic left/right head turn or character spin is used.

## Character sources and limitations

The four lead avatars and the new Vita character used for Idol Penguin are CC0 1.0 VRoid Project sample/preview models distributed by handy.moe. They are genuine rigged VRM assets, but they are **not bespoke character sculpts or final custom likenesses** for the story cast.

Idol Penguin now uses the complete Vita silver-haired anime-girl VRM as its new base. The old generic base-female model has been removed. A rebuilt 3D idol costume is attached to humanoid bones: a soft penguin-themed hood that leaves the entire human anime face uncovered, navy idol coat, snow-white front panel, ice-blue collar, pink bow, pleated skirt, wing-inspired sleeves and winter boots. There is no animal penguin head, beak or eye-patch face.

All five bottom character cards show matching model portraits again, including the new Vita penguin-girl preview. These images are separate from the full-size live 3D VRM characters in the main stage. Those images are separate from the full-size live 3D VRM characters in the main stage.

## Runtime scope

This menu demo currently provides procedural bone-driven idle/wave/cheer animation, automatic blink and optional smile blendshape animation. It does **not** currently include webcam face tracking, microphone lip-sync, VMC/OSC input or a desktop VTuber tracking application. Those features must be implemented separately; do not describe this demo as having live face capture.

## Asset policy

All character files are downloaded by npm run assets into ignored public/models/ directories and are validated before use. The source model and portrait URLs, creator and license are recorded in character-manifest.json. No paid generation service or fal connection is required.
