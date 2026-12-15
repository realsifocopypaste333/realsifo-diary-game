# ZERO TRACE preview — three-stage correction record

**Branch:** `anonymous-code-inspired-rebuild`  
**Scope:** offline 3D model preview and its regression tests only.  
**Asset policy:** reuse the four already-acquired LBG VRMs; do not download new models or alter source model binaries.

## Stage 1 — Correct model presentation
- Apply a runtime-only relaxed arm pose through three-vrm 3.6.1's normalized humanoid rig.
- Verify left and right shoulder-to-hand world-space drop so mirrored coordinate systems cannot silently leave one arm in a T-pose.
- Preserve authored VRM materials, embedded licence metadata and exact model checksums.
- Fit the full-body camera to the posed model bounds and aim face mode at the actual head bone.

## Stage 2 — Improve studio appearance
- Let the CSS gradient studio background show through the WebGL canvas.
- Balance warm key, cool fill and violet rim lighting to reduce white clipping without the previous black/dark material regression.
- Reduce floor metallic response and make the ground grid less visually dominant.
- Clarify in the interface that the pose is presentational and the four models remain candidates.

## Stage 3 — Verify and guard the improvement
- Run syntax checks, manifest/hash/licence tests, and the offline ZIP integrity checks.
- In Firefox, test all four VRMs, expressions and visemes; assert both arms are down; assert full-body framing; capture full-body and face views.
- Assert zero network requests and zero browser console errors.
- Publish the refreshed offline preview only when the complete workflow passes.

## Explicitly not changed
- No model files, model hashes, source licenses, story data, voice packs or other asset releases.
- No character is approved or mapped to Shila, Realsifo, Silvia, Handoko or Idol Penguin.
- No fantasy accessory removal or school-uniform redesign is claimed. Those require separate model-level art work and visual approval.


## Verified result — 2026-12-16

GitHub Actions run [#49677594397](https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49677594397) completed successfully.

| Character model | Left hand drop | Right hand drop | Full-body height in frame |
|---|---:|---:|---:|
| Kael Ronin | 0.511 m | 0.511 m | 86.2% |
| Lyra Archmage | 0.457 m | 0.457 m | 86.2% |
| Nova Valkyrie | 0.491 m | 0.491 m | 86.2% |
| Shade Demon | 0.532 m | 0.532 m | 86.2% |

The run loaded all four VRMs, validated 369 face morph targets, exercised facial expressions and a viseme, captured eight screenshots (four full-body and four face close-ups), made zero remote requests, and reported zero Firefox console errors. Model SHA-256, embedded CC0/commercial metadata, offline build, package manifest, and ZIP integrity tests also passed.

**Release updated:** `idol-penguin-offline-preview-v1`  
**Preview ZIP:** 113,457,521 bytes  
**SHA-256:** `1df6a095cd857bdcb80f64c9acc2a91873d9993e8df2efe4947f0ba0bfa41a54`

The models remain candidates. The improved pose and studio do not convert their fantasy outfits/accessories into approved campus character designs.
