# IDOL PINGUIN — Offline 3D Anime Visual Novel

**A story-driven 3D anime visual novel about friendship, digital privacy, GNU/Linux, Free Software, and creative freedom.**

IDOL PINGUIN follows Shila and her friends at Komputek School. A suspicious sign-in notification and an unexpected photo leak make Shila question how much of her digital life is exposed. With Realsifo, Silvia, and Handoko beside her, she learns how to secure accounts, understand devices and networks, explore GNU/Linux and free software, and turn a difficult experience into a community campaign led by the Idol Penguin mascot.

The primary in-game script is [story/MAIN_STORY_IDOL_PINGUIN_EN.md](story/MAIN_STORY_IDOL_PINGUIN_EN.md); the preserved Indonesian source is [story/MAIN_STORY_IDOL_PINGUIN_ID.md](story/MAIN_STORY_IDOL_PINGUIN_ID.md). The browser edition is designed to be opened directly from a local folder in Firefox or another modern desktop browser. It does not need a web server, a CDN, an account, or an internet connection after the ZIP has been built and extracted.

> **Project status:** the 24-chapter English story and a playable browser-based 3D visual-novel runtime are now in the repository. The runtime uses locally bundled Three.js and original, consistent procedural 3D character meshes and scene geometry. The offline ZIP build and release workflow are being validated. This is a substantial playable vertical slice, **not yet a finished or production-ready commercial game**: full imported character rigs, custom high-detail model art, facial performance capture, English voice playback/lip-sync, extensive human QA, and final device performance reviews remain future production gates.

## Play the offline browser edition

**Stable preview release:** [IDOL PINGUIN Offline ZIP](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/idol-penguin-offline-preview-v1/IDOL-PINGUIN-OFFLINE.zip)

After downloading:

1. Extract the ZIP into a folder.
2. Open **index.html** directly in Firefox.
3. Keep the extracted folder intact. The CSS, JavaScript, Three.js library, sound effects, and screenshots are local support files.
4. Press Enter or Right Arrow to advance. Use AUTO for timed reading. The top controls provide history, local save, settings, and credits.

No installer, build system, local server, external API, or online font is needed to play the packaged edition. WebGL must be available in the browser for the 3D stage. If browser storage is unavailable for local files, the story remains playable but progress may last only for the current session.

The output is one ZIP with a click-to-open HTML entry point and its complete offline support folder. It is intentionally not a single enormous HTML file with hundreds of megabytes of base64 data.

## What the browser game includes

- 24 English story chapters adapted from the repository's complete 24-page story.
- A real WebGL 3D stage rendered with a pinned local Three.js r160 build (MIT); the game does not load Three.js from a CDN.
- Five consistent, project-created character identities: Shila, Realsifo, Silvia, Handoko, and a distinct penguin mascot.
- Reusable 3D locations: school courtyard, classroom, computer lab, home, creative workshop, recording studio, auditorium, community booth, and rooftop.
- Cinematic camera framing, stylized toon materials, lighting, simple idle/blink/pose animation, and scene transitions.
- Player choices, dialogue backlog, chapter progress, local save/continue, auto-read, skip, settings, and an in-game credits screen.
- Offline procedural background music made with Web Audio API, plus a curated local set of 151 Kenney CC0 UI/interface sound effects.
- Six authentic archival GNU/Linux and Free Software screenshots downloaded from their original Wikimedia Commons sources, with a per-image creator/license/credit/hash manifest.
- A safe, read-only GNU/Linux training terminal. It displays clearly labelled illustrative sample output and never executes commands on the player's computer.

## Canonical character and art direction

Character identity must remain stable across chapters. The browser prototype's original mesh cast uses one fixed palette, proportions, hair silhouette, uniform, face, and accessory identity for each character:

| Character | Fixed visual identity |
|---|---|
| Shila | Long midnight-purple hair, seafoam accent, violet eyes, ivory school jacket, rose ribbon, navy lower uniform |
| Realsifo | Short midnight hair with teal strand, teal eyes, round glasses, pale jacket, teal tie |
| Silvia | Silver-lilac bob, pale hair pin, blue eyes, cool ivory jacket, blue accent |
| Handoko | Chestnut spiky hair, amber accent, warm eyes, cream jacket, orange-gold tie |
| Idol Penguin | Separate navy-and-white penguin mascot, orange beak/feet, small gold cape |

The 3D browser models are original procedural meshes, not random avatars selected on each scene. This gives the prototype a consistent cast while the separate VRM candidate library remains unassigned. The repository's 300 generic CC0 VRM models are production candidates, not automatically approved likenesses for the named leads. The character lock file remains the authority for future reviewed VRM replacements. Idol Penguin remains a separate penguin model, never a humanoid avatar.

Visual direction: cinematic 16:9 framing, controlled outlines, soft cel shading, warm morning school light, cooler technical interiors, expressive but readable faces, accessible dialogue contrast, and quiet reaction shots. The character bible is [docs/CHARACTER_AND_VISUAL_BIBLE.md](docs/CHARACTER_AND_VISUAL_BIBLE.md).

## GNU/Linux accuracy and source images

The game teaches real commands but clearly distinguishes their command families. Examples include:

| Command | Actual family |
|---|---|
| `pwd` | Bash builtin; GNU Coreutils also provides an external implementation |
| `ls -lah`, `cat /etc/os-release`, `uname -srmo`, `df -h` | GNU Coreutils |
| `free -h` | procps / procps-ng |
| `lsblk -f` | util-linux |
| `ip -brief address` | iproute2 |
| `systemctl --failed`, `journalctl -b -p warning..alert` | systemd |
| `apt search godot` | Debian APT |

Commands are checked against upstream manuals or Debian man pages. The player terminal is a simulation and uses explicitly illustrative values; it never calls a shell, reads the host, installs packages, changes services, or modifies disks.

The game bundles six real historical screenshots from Wikimedia Commons: Debian 11 GNOME, GNOME Terminal, LibreOffice, Krita, GIMP, and Inkscape. Each image retains its own exact file page, author, date, license, credit, and SHA-256. They are archival images, not current screenshots of the player's machine. The GNOME Terminal capture is from 2007 and includes an old root shell session; it is used only as a historical reference, never as a best-practice instruction.

See [docs/GNU_LINUX_SOURCEBOOK.md](docs/GNU_LINUX_SOURCEBOOK.md).

## Asset libraries already published

The repository has additional resource releases. These packs are useful for later production and authoring, but they are not all loaded by the browser prototype:

- [300 generic CC0 VRM base models — R1/R2/R3](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1) and [R1](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1).
- [Additional community VRM candidates](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-community-vrm-v1). Only retrieved and validated models are counted; candidate-registry entries are not treated as downloaded files.
- [Kenney modular 3D environment bank and Poly Haven HDRI bank](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/vtuber-backgrounds-v1).
- [English Piper offline voice models](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1). Model cards and dataset terms must remain with each model; browser playback and lip-sync are not yet integrated.
- [151 Kenney CC0 UI and interface sound effects](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-audio-cc0-v1).
- [Six authentic GNU/Linux reference screenshots](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-linux-reference-images-v1).

A large library is not the same as a finished game scene. VRM selection, rig checks, scene assembly, optimization, animation, and licensing verification remain explicit steps before those separate libraries can become game content.

## Music, sound, and NCS

The packaged browser edition generates its ambient music procedurally with the Web Audio API. This avoids remote music streams and avoids claiming rights to a recording that is not bundled. The 151 included Kenney SFX are CC0 1.0 and retain their original upstream license files plus per-file hashes.

**NCS tracks are excluded by default.** NCS is not a Creative Commons license. Its standard independent-creator permission covers the creator's own videos and streams on supported platforms; games and other media outside that permission require a separate NCS license. A credit line alone is not sufficient. See the [NCS Usage Policy](https://ncs.io/usage-policy) and [formal terms](https://ncs.io/usage-policy/terms).

The project can consider additional CC0 or CC BY music after the exact recording, creator, license, source, archive, file hashes, and actual loop suitability have been verified. No NC or ND media is included in the default redistributable game.

## Licenses — every component is separate

The game is not governed by one blanket license. The final ZIP contains `THIRD_PARTY_NOTICES.md`, the upstream license notices, and an asset manifest with SHA-256 hashes.

| Component | License / handling |
|---|---|
| Supplied story and English adaptation | CC BY-SA 4.0; the English edition is marked as a translation/adaptation and must retain attribution and ShareAlike obligations |
| Original browser source code, CSS, build tools, and workflows | MIT — see [LICENSE-CODE.md](LICENSE-CODE.md) |
| Original procedural 3D character/stage designs and authored procedural music composition | CC BY-SA 4.0 — credit IDOL PINGUIN contributors, link the license, identify changes, and share adaptations alike |
| Three.js r160 | MIT; include its copyright and license notice |
| Kenney SFX | CC0 1.0; original license texts and per-file hashes preserved |
| Debian screenshot | CC BY-SA 4.0; creator credit and license link required |
| GNOME Terminal screenshot | GPL-2.0-or-later; retain the license notice and source attribution |
| LibreOffice screenshot | GPL-2.0-or-later; retain the license notice and source attribution |
| Krita screenshot | GPL-3.0-or-later; retain the license notice and source attribution |
| GIMP screenshot | CC BY-SA 3.0 option selected from Wikimedia Commons; credit, link, and modification notice required |
| Inkscape screenshot | CC BY-SA 4.0; credit, link, and modification notice required |
| Separate VRM / environment / HDRI packs | Keep each upstream CC0 record and exact per-file source/hash; no generic candidate is auto-approved as a lead character |
| Piper ONNX voice models | Preserve each model card and dataset-specific conditions; repository MIT alone does not erase dataset terms |
| NCS music | Not CC; excluded unless a separate game/media license is obtained in writing |

CC BY 4.0 permits commercial reuse and adaptation with attribution, a license link, and change notice. CC BY-SA 4.0 adds the ShareAlike requirement for adaptations. CC0 is a public-domain dedication to the extent possible under law. NC restricts commercial use; ND restricts sharing adaptations. The project excludes NC and ND assets from the default redistributable game. Read the actual license text and per-file guides: [LICENSE-CODE.md](LICENSE-CODE.md), [docs/PROJECT_CONTENT_LICENSES.md](docs/PROJECT_CONTENT_LICENSES.md), and [docs/THIRD_PARTY_ASSET_LICENSES.md](docs/THIRD_PARTY_ASSET_LICENSES.md).

## Ten-stage production plan

1. **Story and English localization:** preserve all 24 pages, polish natural dialogue, terminology, player choices, and accessibility.
2. **Canonical character identity:** approve model sheets, stable face/hair/uniform/palette/rig, voice identity, and immutable hashes.
3. **Licensed asset acquisition:** curate only relevant images, 3D assets, audio, fonts, UI, and SFX with source and license evidence.
4. **3D locations:** assemble the school gate, courtyard, classroom, computer lab, home, workshop, studio, auditorium, FOSS booth, and rooftop.
5. **Visual-novel runtime:** reliable dialogue, choices, backlog, saves, settings, scene transitions, and chapter navigation.
6. **Character performance:** expressions, gestures, animation blending, lip-sync, and cinematic camera direction.
7. **Sound and voice:** coherent English voice cast, music cues, ambience, SFX, dialogue ducking, and mixing.
8. **GNU/Linux learning:** verified commands, real historical screenshots, safe simulated terminal, and accurate license notes.
9. **Quality assurance:** story continuity, identity consistency, accessibility, Firefox/Linux, browser storage, WebGL, and offline tests.
10. **Reproducible release:** offline ZIP, per-file inventory, hashes, third-party notices, checksums, and independent release validation.

Full acceptance criteria are in [docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md](docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md).

## Build and test

The offline package is produced by GitHub Actions using:

- `tools/build_linux_reference_images.py` — retrieves the original GNU/Linux screenshots and writes exact image-license records.
- `tools/build_cc0_audio_pack.py` — retrieves the pinned Kenney CC0 sound library, checks all 151 OGG files, and writes per-file hashes.
- `tools/build_offline_game.py` — vendors Three.js r160, assembles local images/audio, generates license notices and hashes, checks JavaScript syntax, and creates `dist/IDOL-PINGUIN-OFFLINE.zip`.
- `tools/check_offline_game.py` — regression checks for offline references, chapters, 3D runtime, terminal safety, and story continuity.
- `.github/workflows/offline-html-game.yml` — builds, tests, and publishes the offline preview ZIP.

No third-party JavaScript, images, CSS, fonts, or sound are loaded at play time.

## Repository map

- `game/` — offline browser game entry point, styles, and runtime.
- `story/` — preserved Indonesian source and complete English adaptation.
- `assets/` — asset catalogs, audio records, voice metadata, and character model locks.
- `docs/` — roadmap, visual bible, GNU/Linux sourcebook, scene mapping, license guide.
- `tools/` — deterministic source acquisition, validation, and package builders.
- `.github/workflows/` — asset and offline-game release pipelines.

**Project principle:** preserve the story, keep character identities consistent, use only verifiably licensed files, and never claim a build is finished until the ZIP has been tested from a clean extracted folder with the browser disconnected from the network.


## Total rebuild in progress — IDOL PINGUIN: ZERO TRACE

The project is now moving to a **complete visual and technical rebuild** on the dedicated branch [anonymous-code-inspired-rebuild](https://github.com/realsifocopypaste333/realsifo-diary-game/tree/anonymous-code-inspired-rebuild). The new direction is an original cinematic 3D anime cyber-thriller visual novel, taking only broad presentation inspiration from premium hacker / science-fiction VNs such as *ANONYMOUS;CODE*. Its characters, plot, art, interface, soundtrack and assets will remain original.

**Important:** the earlier idol-penguin-offline-preview-v1 ZIP is a low-fidelity browser prototype. Its procedural placeholder meshes, unintegrated model bank and unintegrated voice bank do **not** meet the new visual target. Do not treat it as the final game. The rebuild will not be promoted to master or labelled final until its ten evidence-based gates pass.

Read the [10 mandatory rebuild gates](docs/ANONYMOUS_CODE_INSPIRED_REBUILD_10_STEPS.md), [new character art bible](docs/REBUILD_CHARACTER_ART_BIBLE.md), and [offline voice / lip-sync architecture](docs/REBUILD_VOICE_AND_LIPSYNC.md). Character and voice manifests fail closed: no VRM or voice is approved simply because it is present in an asset pool.


The rebuild now also has a [sourced asset review](docs/REBUILD_ASSET_SOURCE_AUDIT.md) covering a four-avatar CC0 VRM/GLB pack, a separately animated CC BY 4.0 penguin candidate, and the Kokoro LiteRT offline voice-generation candidate. These are research candidates only; the exact source files still need acquisition, hashing, import tests, visual/voice review and approval. The CI rejects premature approval states and runs negative regression tests.
