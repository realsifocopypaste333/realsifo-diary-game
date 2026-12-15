# Third-Party Notices — IDOL PINGUIN: ZERO TRACE 3D VTuber Preview

This preview keeps the license of each component separate. A project-wide license does not override source model or library conditions.

## 1. LBG Studios 3D humanoid VRM models

**Source pack:** [Cyber-Fantasy 3D Avatar Pack #1](https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1)  
**Creator / embedded VRM author:** sdesharches / LBG Studios  
**Source-page license statement:** CC0 1.0 Universal.  
**Embedded metadata checked in each included VRM:** `author = LBG Studios`, `licenseName = CC0`, `commercialUssageName = Allow`, `allowedUserName = Everyone`.

Four actual VRM files are distributed in this ZIP:
| Included model file | Embedded title | Source fiche bone claim | Source fiche triangle claim | SHA-256 |
|---|---|---:|---:|---|
| `models/Kael_Ronin.vrm` | LBG_Kael_Ronin | 129 | 38,259 | `2cda3f82a03c37ad88fb7055d04535eeb8c8ae05eee2eb5c6b8f7aaeabba4bb4` |
| `models/Lyra_Archmage.vrm` | LBG_Lyra_Archmage | 162 | 31,960 | `92b49c20f32da65e9cebdaf23259b9eb31288a0bc479d5f972959d155a303591` |
| `models/Nova_Valkyrie.vrm` | LBG_Nova_Valkyrie | 155 | 27,614 | `ed3412de622de8c297e558117abadaf99d5e72c503976304b6cd17b67a3de791` |
| `models/Shade_Demon.vrm` | LBG_Shade_Demon | 149 | 36,874 | `4d79d570fa1757b9bb274e224c79778c445188c12988eeba775e09c27ad93cde` |

The four files are VRM binary containers (GLB 2.0 with the legacy `VRM` extension). The same original VRM bytes are also embedded as base64 in local classic-script payloads under `models-data/`; those scripts are decoded in memory and passed to `GLTFLoader.parse()` so Firefox can load the exact model offline from `file://` without fetch/XHR. SHA-256 is checked against the source VRM before packaging. The included Godot-named `.glb` exports from the original source archive were only 132-byte stubs and are **not** used.

The original `LICENCE.txt` and `FICHE_BOUTIQUE.md` for every model are retained in `licenses/source/`. This project does not claim that these source models are the final named game cast. Future changes to hairstyles, costume, accessories, colour, topology, or facial systems must be recorded as modifications and reviewed before the models are promoted to final canonical cast members.

CC0 legal code: https://creativecommons.org/publicdomain/zero/1.0/

## 2. Three.js

- Package: `three`
- Version: 0.186.0 (pinned)
- License: MIT
- Source: https://github.com/mrdoob/three.js
- Original license text: `licenses/THREE-LICENSE.txt`

Copyright and permission notice are retained in the included MIT license.

## 3. @pixiv/three-vrm

- Package: `@pixiv/three-vrm`
- Version: 3.6.1 (pinned)
- Copyright holder: pixiv Inc.
- License: MIT
- Source: https://github.com/pixiv/three-vrm
- Original license text: `licenses/THREE-VRM-LICENSE.txt`

The library loads VRM metadata, humanoid bones, materials, expressions, look-at and spring-bone components for Three.js.

## 4. Project-created preview and build code

The viewer HTML, CSS, UI, build script, validation logic, and glue code authored for this project are released under MIT as stated in `LICENSE-CODE.md`. The Zero Trace story remains governed by `LICENSE-STORY.md`; it is not relicensed by this model-preview archive.

## 5. No unlicensed audio or NCS

This preview does not bundle NCS tracks, commercial music, third-party TTS weights, or unlicensed audio. The current preview uses no remote audio. Future music, voices, sound effects, fonts, penguin model, and environment assets must have their own source and license records before inclusion.

## 6. Per-file integrity

`ASSET-MANIFEST.json` records each distributed file's byte count and SHA-256. The source archive SHA-256 is recorded there too. The sidecar `IDOL-PINGUIN-OFFLINE.zip.sha256` covers the final ZIP itself.
