# Idol Penguin Girl — 3D Character Replacement

## Required result

Replace the temporary penguin symbol with a real, detailed anime girl wearing a recognizable penguin costume. The intended design is a full-body character, not a penguin animal mesh and not a simple mascot primitive.

Visual requirements:
- Clearly readable anime girl face, expressive eyes, detailed hair and a friendly expression.
- Black / midnight penguin hood with eyes and a small yellow beak; white belly panel; warm yellow/orange feet accents.
- Penguin-inspired sleeves or flippers, with believable folds and material details.
- Detailed silhouette, clean topology, proper UVs and PBR textures. Low-poly / faceted / blocky styling is forbidden.
- Match the existing IDOL PINGUIN palette and the visual quality of the already-approved character cards.

Animation requirements:
- Prefer a humanoid-rigged GLB with named skeleton bones, face/blink morphs and at least one authored idle animation.
- The title menu should show breathing, blinking, small head motion, a friendly wave and subtle flipper/hand motion. No continuous Y-axis character spin.
- If the delivered model has no authored clips, it is not accepted as a finished animated character; it needs rigging and an authored idle/action set before integration.

## Candidate reference

[Cozy Penguin Hoodie Daydream — Meshy community model](https://www.meshy.ai/posts/cozy-penguin-hoodie-daydream-01a22b43-3fe2-77f6-b770-f59a8a9fc341)

The public listing describes a sleepy anime character in a light-blue penguin hoodie, with short grey hair, blush, a beak detail, scarf and accessories. The listing marks the community model CC0. It is a visual candidate only: its downloadable GLB and rig/animation contents have not yet been obtained or verified for this repository.

Meshy download access is account/plan-dependent. Do not replace the missing file with an imitation primitive mesh or a low-detail placeholder.

## Expected repository file

Place the verified, licensed, rigged glTF 2.0 binary at:

`public/models/idol-penguin-girl.glb`

Keep the source page, creator, license evidence and a SHA-256 checksum beside the asset in the project manifest. Before enabling it in the main menu:
1. Confirm the downloaded file is a valid GLB 2.0.
2. Inspect the actual model in Blender or a glTF viewer from front, side and back.
3. Verify it is detailed enough at both menu distance and close-up.
4. Verify skeleton / animation clips and test that the idle does not spin the character.
5. Run the demo's asset/build regression checks.

Until that file is supplied and verified, the current penguin symbol remains a temporary placeholder. Do not claim the anime penguin-girl replacement is complete.
