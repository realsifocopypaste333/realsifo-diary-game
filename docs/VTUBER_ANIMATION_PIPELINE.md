# VTuber animation pipeline

## Active animation runtime

The former procedural character-motion controller has been removed. The selected VRM 0.x avatar now plays a sourced idle loop through Babylon.js 5.19.0 and the existing `babylon-vrm-loader` 2.0.0.

The clip is a glTF 2.0 binary using `VRMC_vrm_animation` 1.0. Babylon's generic glTF loader imports the source rig and animation group. The source rig is kept as a hidden animation driver; only the source nodes explicitly mapped by the VRMA humanoid extension are applied to the selected avatar.

Runtime integration lives in `src/vrma-idle.js`. It:
- samples the VRMA with a Babylon `AnimationGroup`;
- captures source and destination rest-pose rotations;
- builds a normalized target humanoid hierarchy under the selected stage slot;
- converts the animated source pose into humanoid-normalized rotation;
- reapplies that normalized motion using the target avatar's own parent-world and local rest rotations;
- applies the VRM 0.x coordinate conversion used by the Pixiv reference implementation;
- updates the selected avatar's hips position using the source/destination rest hips-height ratio;
- applies spring-bone simulation after the retargeted pose.

This keeps the app on its existing Babylon 5 runtime and avoids mapping source helper nodes directly onto unrelated target bones.

## Verified source animation

- **File:** `idle_loop.vrma`
- **Source:** [pixiv/ChatVRM — public/idle_loop.vrma](https://github.com/pixiv/ChatVRM/blob/main/public/idle_loop.vrma)
- **License:** MIT, Copyright (c) 2023 pixiv Inc.; see [third-party notice](../assets/animations/THIRD_PARTY_NOTICES.md)
- **Container:** glTF 2.0 binary, `VRMC_vrm_animation` 1.0
- **Size:** 157,664 bytes
- **Duration:** 10.37508297 seconds
- **Animation:** 28 channels, 250 samples per track
- **Humanoid mapping:** 22 mapped bones, 21 with actual animation channels

Actual animated humanoid tracks include hips, spine, chest, upper chest, neck, both shoulders, both upper arms, both lower arms, both hands, and both leg/foot chains. The mapped humanoid head is not animated. The separate node named `head` is a source helper and is intentionally ignored.

The clip's source repository does not claim professional motion-capture provenance, so it is described here as a sourced idle animation rather than mocap.

## Rest-pose retargeting

The implementation follows the VRM Animation specification's [how-to transform a human pose guide](https://github.com/vrm-c/vrm-specification/blob/master/specification/VRMC_vrm_animation-1.0/how_to_transform_human_pose.md) and the humanoid retargeting logic documented in [h-yanagawa/babylon-vrm](https://github.com/h-yanagawa/babylon-vrm).

For a mapped source bone:
1. Capture the VRMA source bone's world-rest rotation and the nearest mapped humanoid parent's world-rest rotation.
2. Convert each source animated local rotation to a normalized humanoid rotation by removing its source T-pose/rest basis:
   `sourceParentWorld * sourceAnimatedLocal * inverse(sourceBoneWorldRest)`.
3. Apply the normalized rotation to the destination rig with the destination's captured parent and bone rest rotations:
   `inverse(targetParentWorldRest) * normalized * targetParentWorldRest * targetBoneLocalRest`.
4. Scale hips translation by the destination/source rest hips-height ratio.
5. For VRM 0.x targets, mirror the normalized quaternion X/Z components and hips-translation X/Z components. This follows the compatibility conversion in pixiv's [createVRMAnimationClip](https://github.com/pixiv/three-vrm/blob/dev/packages/three-vrm-animation/src/createVRMAnimationClip.ts), which is required for this project's VRM 0.x avatars.

Source helper nodes are never mapped by their names. The humanoid mapping table in `assets/animations/idle_loop.manifest.json` records the exact VRMA node index and name for every retargeted bone.

## Safety and frame order

- Imported glTF animations do not auto-start; the source rest pose is captured before the selected idle is played.
- The runtime requires hips, spine, both upper/lower arms and both hands. A target avatar missing these bones is rejected.
- Both upper arms must pass the first-frame anti-T-pose angular check.
- Every quaternion track and the hips translation track must pass the loop seam tolerance in `npm run check:animations`.
- On every rendered frame the animation group samples first, the source pose is retargeted second, the VRM spring-bone simulation runs third, and the visible meshes render afterward.
- Spring-bone update uses seconds, matching the existing loader API.
- When a card changes, the source animation container, normalized rig and old avatar are disposed.

## Facial features and tracking limits

The idle clip itself has no facial-expression or look-at tracks. The runtime separately drives irregular blinking through each model's own authored VRM 0.x Blink blendshape. The automated audit of the current five avatars found Blink, Blink_L and Blink_R, but no LookLeft, LookRight, LookUp or LookDown presets. Therefore automatic gaze shifts are inactive for the current cast; the controller can use authored directional presets if a future VRM provides them. No guessed eye-bone rotations are used. Webcam tracking, microphone lip-sync, live camera-based gaze tracking and VMC/OSC input are outside this runtime.

## Automated checks

`npm start` provisions VRM models, environment, soundtrack, the VRMA file and its sidecar humanoid map.

`npm run check:animations` validates:
- VRMA binary header, declared length and VRMC extension version;
- exact source node indices and names for all mapped animation channels;
- both upper-arm rotations after source-rest normalization;
- animation duration and sample count;
- first/last quaternion and translation seam continuity.

`tools/check-demo.mjs` verifies the app connects the selected-avatar lifecycle to the retargeter and applies the spring update after the retargeted pose. GitHub Actions performs the build and source syntax checks.

Automated checks do not replace a human visual review. The final art-quality check is to open the served build and inspect Darkness and the remaining four avatars at the start, mid-loop and loop boundary for sleeve clearance, elbow alignment, hand placement, spring-bone behaviour and the waist-up crop.
