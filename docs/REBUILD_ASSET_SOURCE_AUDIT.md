# Rebuild Asset Research and Selection Audit

**Status:** sourced candidates only. Nothing in this document is approved for final release until the exact original files are acquired, hashed, imported and reviewed.

This audit is intentionally stricter than a search-results shortlist. A license claim on a source page is useful evidence, but it does not prove that the exact downloaded files are intact, that every model's embedded VRM metadata permits redistribution/performing, or that the models look right in the actual game.

## 1. Four distinct anime/cyber-fantasy humanoid VRM candidates

**Source:** https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1

The pack page identifies four different rigged humanoid avatars and states CC0 1.0 Public Domain, including commercial game use:
- Nova Valkyrie — 155 bones, 27.6k triangles, cyan; cyber wings, halo, visor and back katana.
- Kael Ronin — 129 bones, 38.2k triangles, gold; pauldrons, cyber collar/scarf and a shoulder drone.
- Lyra Archmage — 162 bones, 31.9k triangles, violet; crown, flowing cape, crystal staff and halo.
- Shade Demon — 149 bones, 36.8k triangles, crimson; horns, tail, pauldrons and dark cape.

The page advertises both VRM and GLB, 15 facial expressions, lip-sync-ready faces and SpringBones, in a 55 MB ZIP named `LBG_CyberFantasy_Pack1_ALL4.zip`. Source page also states the pack is built on official CC0 VRoid bases with original kitbash attachments by LBG Studios; attribution is optional but appreciated.

**Why this is a serious candidate:** four separate models are already rigged, have substantial facial control compared with a static mesh, and are authored for VTubing and game engines. This is much closer to the requested 3D anime direction than primitive placeholder characters.

**Why this is not yet approved:** the source page uses a fantasy/cyber accessory theme (wings, halo, visor, katana, crown, staff, horns, cape), while the new story is a campus cyber-thriller. We need to inspect the actual meshes and textures, decide which base fits each story identity, create matching original outfits/accessories, verify facial visemes and material behaviour, and capture matching close-up/medium/wide shots. Do not map Nova/Kael/Lyra/Shade to Shila/Realsifo/Silvia/Handoko solely by colour or name. The exact archive has not yet been acquired or hashed in this rebuild.

**Audit state:** `candidate / not downloaded / not imported / not approved`.

## 2. Separate animated penguin mascot candidate

**Source:** https://vinish.dev/free-3d-models/penguins

The source page lists ten separate rigged penguin species under CC BY 4.0. The King Penguin entry is listed at 27,672 triangles and about 1.2 MB as GLB, with the following six animation clips: Idle, Walk, Call, Flap, Slide and Swim. The page explicitly permits commercial game use and model modifications, provided the required credit is retained and changes are indicated.

**Required credit in the final game if this exact source is used:**

> “King Penguin” by vinish.dev (https://vinish.dev/free-3d-models/), CC BY 4.0. Modified for IDOL PINGUIN: ZERO TRACE (list the actual modifications made).

**Why this is a candidate:** it is a genuine separate penguin model with a real animal rig and animation set, rather than a sphere-and-cone mascot or a humanoid VRM pretending to be a penguin.

**Required redesign:** this model is a natural-species penguin. The final mascot still needs a bespoke, recognisable campaign identity (for example, a teal/navy scarf or cape, a small gold badge, expressive eyes and authored mascot poses). The exact GLB must be imported, tested and hashed before use. All six source animations must be inspected; the mascot-specific performance and accessories are new work.

**Audit state:** `candidate / not downloaded / not imported / not approved`.

## 3. VRM permissions are more than a file-format label

VRM carries multiple distinct permission fields:
- Whether the model may be used commercially.
- Who may perform/act as the avatar.
- Whether the model may be redistributed.
- Whether it may be modified.
- The license/conditions URL and any creator restrictions.

Official VRM documentation: https://vrm.dev/en/vrm/meta/license/

Pixiv's VRoid FAQ explains that models have individual redistribution/modification and attribution conditions: https://vroid.pixiv.help/hc/en-us/articles/360014193033-About-license-data-for-VRM-files

A useful special case is VRoidPreset_A–Z. Pixiv says these sample model files can be used in for-profit and non-profit activity, modified and redistributed under Pixiv's own conditions, without mandatory creator credit; **they are not CC0**, and certain redistribution-as-CC0 or resale of source model files is prohibited. Source: https://vroid.pixiv.help/hc/en-us/articles/4402394424089-VRoidPreset-A-Z

The VRoid sample-model FAQ separately warns that not all sample models are CC0 and names the specific CC0 sample set: https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use

Therefore:
- Never infer the VRM license from the fact that it opens in VRoid Studio.
- Never infer the license of artwork from the Blender or VRoid application license.
- Never infer CC0 from a registry description alone; preserve the individual source's evidence.
- Reject any model if redistribution, modification, commercial-use or performer permissions required by the release are missing or contradictory.
- Retain each model's creator, name, source URL, original filename, embedded metadata dump, external license, source hash and approved export hash.

## 4. Local Three.js VRM renderer

**Renderer candidate:** https://github.com/pixiv/three-vrm

The upstream repository's `LICENSE` on the inspected development branch is MIT (copyright pixiv Inc.). The exact release tag/package and dependency graph must still be pinned before bundling. Three.js, three-vrm and every transitive add-on/library require their own local notices and checksums.

Use a version pair tested together, not the latest version of each package independently. The browser archive must contain the built local UMD/ESM bundles and every decoder/worker/shader resource. No CDN or network fetch is allowed from the final player.

## 5. Per-character English TTS candidate

**Primary audition candidate:** https://huggingface.co/litert-community/Kokoro-82M

The upstream model card declares Apache-2.0 and describes a 295 MB LiteRT-LM package with 54 voices and self-contained text front-ends across nine languages/dialects. The card states the CPU profile can use roughly 0.7–0.95 GB peak memory; the GPU-oriented profile is roughly 0.35–0.5 GB. That is a build-time audition/inference candidate, not a reason to make the downloaded game depend on a large runtime.

**Target architecture:** synthesize every English line during the asset-build phase, audition and approve a distinct voice profile per character, then package only the final local voice clips and line-alignment metadata. The offline game itself should not need to download or run a TTS model. This reduces runtime memory use and avoids browser speech API inconsistency.

The exact model revision, archive digest, inference library, front-end, voice ID, output permissions and all bundled component notices must be checked before production use. An Apache-2.0 model card does not make an unrelated wrapper or phonemizer Apache-2.0 automatically. Keep the existing Piper English voices as a comparison/fallback candidate only after individual model cards and dataset terms are reviewed. Exclude Coqui XTTS-v2 under CPML from the commercial-capable distribution unless a separate license is obtained.

## 6. What is not being selected

- The earlier 300 Polygonal-Mind CC0 VRM base models remain a generic candidate library, not a finished canonical cast. Some of this bank has a low-poly/voxel aesthetic that may not satisfy the new high-quality hero look.
- The 50-model CC0 Broadside pack (where inspected) has 9,082–13,933 triangles, 67 bones and 17 expressions per model. It may be suitable for stylised background tests, but it is not automatically the right high-detail hero cast.
- The previous browser runtime's primitive procedural human meshes are rejected as final characters.
- A CC0 static model is not automatically animated or lip-sync capable. Inspect the actual GLB/VRM to confirm the rig, clips and blendshapes.
- NCS music is not Creative Commons. Do not bundle it without an explicit license granting game redistribution.

## 7. Required acquisition and approval record

For every future imported asset:
1. Save the original archive/model unchanged in a source staging location.
2. Record source page, creator, original filename, date downloaded, exact license, required credit, allowed modifications/redistribution/commercial use and performer permission where applicable.
3. Calculate SHA-256 for the original archive and every extracted asset.
4. Run archive path-traversal checks before extraction; reject symlinks or suspicious paths.
5. Inspect the mesh, topology, textures, rig, spring bones, expressions, visemes and animation clips in a real viewer.
6. Import the asset into the pinned renderer and test it from the local offline file.
7. Produce screenshots/contact sheets using the same scene lighting and camera.
8. Record the reviewer and a reasoned pass/reject decision. A candidate becomes approved only after every gate passes.
9. Add its full attribution/license notice and exact file hash to the final ZIP.
10. Re-run the complete offline package test after the asset is added.

The machine-readable candidate records live in `rebuild/manifests/character-locks.json` and `rebuild/manifests/asset-candidates.json`. Current selections remain pending.
