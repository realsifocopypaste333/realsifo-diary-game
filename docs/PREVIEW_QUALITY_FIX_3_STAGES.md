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
