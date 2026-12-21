# VTuber animation pipeline

## Current state

The former procedural character-motion controller has been removed. The runtime currently loads one VRM 0.x avatar and runs its spring-bone simulation, but it does **not** play a character animation. This is intentional: the old stack cannot consume the VRM Animation format, and writing approximate rotations against raw bone nodes would risk recreating the T-pose and arm-placement problems.

A real idle clip has been staged at `assets/animations/idle_loop.vrma`. It is provisioned into `public/animations/`, copied into `dist/animations/`, and checked by `npm run check:animations`.

## Verified animation source

- **File:** `idle_loop.vrma`
- **Source:** [pixiv/ChatVRM — public/idle_loop.vrma](https://github.com/pixiv/ChatVRM/blob/main/public/idle_loop.vrma)
- **Source project:** [pixiv/ChatVRM](https://github.com/pixiv/ChatVRM), archived by pixiv
- **License:** MIT, Copyright (c) 2023 pixiv Inc. The license notice is bundled in [assets/animations/THIRD_PARTY_NOTICES.md](../assets/animations/THIRD_PARTY_NOTICES.md).
- **Container:** glTF 2.0 binary, `VRMC_vrm_animation` 1.0
- **Exact source size:** 157,664 bytes
- **Duration:** 10.37508297 seconds
- **Animation data:** one animation, 28 channels, 250 time samples per track
- **Humanoid map:** 22 mapped humanoid bones

The inspected clip includes rotation tracks for both shoulders, upper arms, lower arms and hands, plus mapped spine, chest, upper chest, neck and leg bones. Hips also carries translation and rotation tracks. The extension maps 22 humanoid bones, but only 21 mapped bones have animation channels: the mapped humanoid head is not animated. A separate source node named `head` is not the extension's mapped humanoid head node, so a retargeter must not blindly bind that helper node to the avatar's head.

The clip has **no facial expression track and no look-at track**. Auto-blink and eye/gaze control therefore must remain separate systems. The 28 channels also include source helper nodes that are not part of the 22-name humanoid map; only the mapped humanoid tracks should be retargeted.

The asset's source repository is licensed MIT. The file's provenance is kept explicit rather than described as motion-capture: pixiv's repository bundles it as an idle-animation asset, but the source does not claim it was captured by a professional mocap system.

## Why playback is not enabled yet

The current project pins Babylon.js 5.19.0 and `babylon-vrm-loader` 2.0.0. That loader is an older VRM 0.x loader; it is not a VRMA loader. A VRMA file is not a normal glTF animation that can safely be pointed at the existing VRM skeleton without parsing its humanoid extension and compensating for the source/target rest poses.

The researched Babylon-native option is [`h-yanagawa/babylon-vrm`](https://github.com/h-yanagawa/babylon-vrm). Its README documents VRM 0.x/1.0 loading, a normalized humanoid rig, VRMA parsing and retargeting, spring bones, expressions and look-at support. It requires Babylon.js 8.x or 9.x and is currently consumed by cloning/building the Git workspace; it is not published as a normal npm package. It is a promising integration candidate, **not yet an adopted dependency**. Before switching the live app, validate its loader against every project VRM 0.x model and run its VRMA playback fixture through the same scene lifecycle used by the menu.

Relevant upstream implementation references:
- [Babylon VRM port README](https://github.com/h-yanagawa/babylon-vrm)
- [VRMA animation group retargeter](https://github.com/h-yanagawa/babylon-vrm/blob/dev/packages/babylon-vrm-animation/src/createVRMAnimationGroup.ts)
- [VRM loader integration tests](https://github.com/h-yanagawa/babylon-vrm/blob/dev/packages/babylon-vrm-core/src/tests/loadVrmAsync.integration.test.ts)

## Required implementation and acceptance gates

1. Upgrade the Babylon runtime and replace the legacy loader with a VRM runtime that explicitly supports both the project's VRM 0.x models and `VRMC_vrm_animation` playback. Pin a known commit or release; do not install a floating Git branch.
2. Load the avatar and capture/use its normalized humanoid rest pose. Parse the VRMA extension and retarget mapped humanoid tracks to that rig. Do not bind source helper nodes to unrelated raw bones.
3. Play the idle clip with a controlled loop. Check the first/last keyframe continuity and the hips translation before enabling looping. Use a fade/transition when changing clips or replacing the selected avatar.
4. Update the VRM runtime, animation group, look-at and spring-bone systems in a deliberate per-frame order. Dispose animation groups and their observers when the selected avatar changes.
5. Test the real `Darkness` model first, then all four remaining roster models. Inspect shoulders, elbows, wrists, finger/hand position, chest and head in the actual waist-up camera. A test passes only when neither T-pose nor arm/body intersections appear.
6. Add facial animation separately: irregular blink timing and smoothed gaze are not present in this source clip. They must use the model's actual VRM expressions/look-at interface, not guessed bone offsets.
7. Capture and inspect browser screenshots at the start, during the loop, and at the loop seam. Do not label the animation “natural” or enable autoplay until those visual checks pass.

## Professional motion-capture option

[Rokoko's 10 free everyday-idle mocap recordings](https://www.rokoko.com/resources/rokoko-mocap-10-free-everyday-idle-animations) are a second, higher-provenance source candidate. Rokoko describes them as recordings captured with its motion-capture tools, full-body including finger movement, exported as 30 FPS FBX on a Mixamo skeleton, and usable in commercial projects. The download page requires its registration form, so those files have **not** been added here. Once obtained, the original FBX files should be retained with their license/source record and converted to VRMA with a tested rest-pose retargeter.

A separately available browser library, [Shapeweld's free VRMA collection](https://shapeweld.com/tools/vrm-animations), offers idle, weight-shift and other clips and states that the clips may be used commercially. Its page does not establish a motion-capture provenance, so it is a useful extra source for evaluation, not a substitute for the Rokoko mocap source when capture provenance is required.
