# IDOL PINGUIN — Chapter 01 Offline 3D Anime Visual Novel Demo

**A complete one-chapter 3D anime visual novel about friendship, digital privacy, and choosing how to protect one another.**

Chapter 01, **The Message at 08:13**, follows Shila through one unsettling morning at Komputek School. A blocked sign-in alert and a strange message make her question how much of her digital life is exposed. With Realsifo, Silvia, and Handoko beside her, she preserves evidence, checks official account settings, removes public location clues, and chooses how to share practical safety advice. The chapter reaches a complete emotional ending; the wider 24-page source story is preserved, but its other pages are not playable chapters in this demo.

The primary in-game script is [story/MAIN_STORY_IDOL_PINGUIN_EN.md](story/MAIN_STORY_IDOL_PINGUIN_EN.md); the preserved Indonesian source is [story/MAIN_STORY_IDOL_PINGUIN_ID.md](story/MAIN_STORY_IDOL_PINGUIN_ID.md). The browser edition is designed to be opened directly from a local folder in Firefox or another modern desktop browser. It does not need a web server, a CDN, an account, or an internet connection after the ZIP has been built and extracted.

 > **Demo scope:** exactly **one playable chapter**. It contains four cinematic scene transitions, five consistent character identities, two meaningful player choices, two alternate endings, dialogue history, local save/continue, settings, procedural offline music, 151 local Kenney CC0 sound effects, and six credited GNU/Linux reference images. It is a focused demo, not a 24-chapter game. It is **not yet a finished or production-ready commercial game**. Full imported character rigs, English voice playback/lip-sync, extensive human QA, and device performance reviews remain future production gates.

## Build the one-chapter offline demo

Pushes to `demo-sifo-diary-game` run the offline build and validation workflow. The ZIP is published as a GitHub Actions artifact for 30 days; preview builds do not create GitHub Releases.

Open the [Actions page](https://github.com/realsifocopypaste333/realsifo-diary-game/actions/workflows/offline-html-game.yml) and download the latest successful `idol-penguin-chapter-01` artifact.

After downloading:

1. Extract the ZIP into a folder.
2. Open **index.html** directly in Firefox.
3. Keep the extracted folder intact. The CSS, JavaScript, Three.js library, sound effects, and screenshots are local support files.
4. Press Enter or Right Arrow to advance. Use AUTO for timed reading. The top controls provide history, local save, settings, and credits.

No installer, build system, local server, external API, or online font is needed to play the packaged edition. WebGL must be available in the browser for the 3D stage. If browser storage is unavailable for local files, the story remains playable but progress may last only for the current session.

The output is one ZIP with a click-to-open HTML entry point and its complete offline support folder. It is intentionally not a single enormous HTML file with hundreds of megabytes of base64 data.

## What the browser game includes

- Exactly one playable English chapter, **The Message at 08:13**, with four scene transitions, two meaningful choices, and two alternate endings. The original 24-page source script remains preserved in `story/` but is not a playable multi-chapter campaign in this demo.
- A real WebGL 3D stage rendered with a pinned local Three.js r160 build (MIT); the game does not load Three.js from a CDN.
- Five consistent, project-created character identities: Shila, Realsifo, Silvia, Handoko, and a distinct penguin mascot.
- Reusable 3D locations: school courtyard, classroom, computer lab, home, creative workshop, recording studio, auditorium, community booth, and rooftop.
- Cinematic camera framing, stylized toon materials, lighting, simple idle/blink/pose animation, and scene transitions.
- Two consequential choices, branch-specific endings, dialogue backlog, single-chapter progress, versioned local save/continue, auto-read, skip, settings, and an in-game credits screen.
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

1. **One-chapter demo story:** complete and polish Chapter 01 while preserving the 24-page source script separately; do not expose additional playable chapters in this demo.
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
- `.github/workflows/offline-html-game.yml` — builds and validates the one-chapter ZIP, then uploads it as a 30-day Actions artifact; it does not publish a Release.

No third-party JavaScript, images, CSS, fonts, or sound are loaded at play time.

## Repository map

- `game/` — offline browser game entry point, styles, and runtime.
- `story/` — preserved Indonesian source and complete English adaptation.
- `assets/` — asset catalogs, audio records, voice metadata, and character model locks.
- `docs/` — roadmap, visual bible, GNU/Linux sourcebook, scene mapping, license guide.
- `tools/` — deterministic source acquisition, validation, and package builders.
- `.github/workflows/` — asset and offline-game release pipelines.

**Project principle:** preserve the story, keep character identities consistent, use only verifiably licensed files, and never claim a build is finished until the ZIP has been tested from a clean extracted folder with the browser disconnected from the network.
