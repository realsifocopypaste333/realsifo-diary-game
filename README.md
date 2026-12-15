# IDOL PINGUIN — 3D Anime Visual Novel

**A story-driven 3D anime visual novel about friendship, digital privacy, GNU/Linux, Free Software, and creative freedom.**

IDOL PINGUIN follows Shila, Realsifo, Silvia, and Handoko at Komputek School. When Shila discovers that private photos and location information may have been exposed, her friends help her respond safely, understand her devices and network, explore GNU/Linux and Free Software, and turn what they learn into a community campaign led by the Idol Penguin mascot.

The intended game combines expressive 3D anime characters, cinematic school environments, a polished visual-novel dialogue system, emotional music, carefully mixed sound effects, English voices, and short interactive learning scenes.

> **Project status:** the story adaptation, art/production documentation, initial licensed asset libraries, source builders, and GitHub Actions pipelines are being assembled. This repository is **not yet a finished or playable game**. The game engine project, locked character models, implemented scenes, dialogue runtime, animation/lip-sync, soundtrack integration, and complete end-to-end release still need to be built and tested. Do not mistake an asset library or a green documentation check for a finished game.

## Main story — English edition

- **In-game script:** [story/MAIN_STORY_IDOL_PINGUIN_EN.md](story/MAIN_STORY_IDOL_PINGUIN_EN.md)
- **Preserved Indonesian source:** [story/MAIN_STORY_IDOL_PINGUIN_ID.md](story/MAIN_STORY_IDOL_PINGUIN_ID.md)
- **Length:** 24 pages / story sections.
- **Genre:** 3D anime school-life visual novel, technology, friendship, and digital privacy.
- **Main cast:** Shila, Realsifo, Silvia, Handoko, and the separate Idol Penguin mascot.
- **Default game language:** English for every menu, dialogue line, subtitle, tutorial, notification, voice line, achievement, credit, and accessibility label.

The new English edition is a translation/adaptation of the supplied Indonesian script. It preserves the original 24-page story and characters while making the dialogue natural for an English-language visual novel. The source text remains preserved as a separate file; the English adaptation does not silently overwrite it.

## Visual direction

<details>
<summary>View real GNU/Linux visual references (archival images with license notices)</summary>

### Debian 11 GNOME desktop — 2021 archival reference

![Debian 11 with GNOME desktop](https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Debian_11_with_GNOME_desktop.png/1280px-Debian_11_with_GNOME_desktop.png)

Source: [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Debian_11_with_GNOME_desktop.png). Creator: Граймс. License: CC BY-SA 4.0. Credit and indicate modifications when redistributed.

### GNOME Terminal — 2007 archival reference

![GNOME Terminal archival screenshot](https://upload.wikimedia.org/wikipedia/commons/6/6d/Screenshot-gnome_terminal.png)

Source: [Wikimedia Commons file page](https://commons.wikimedia.org/wiki/File:Screenshot-gnome_terminal.png). Commons file page reports GPL-2.0-or-later. This is a historical screenshot and contains an old root shell session; it must not be used to teach routine root-shell work.

These are real images from their source pages, not fabricated screenshots or current captures from the player's computer. See [GNU/Linux Sourcebook](docs/GNU_LINUX_SOURCEBOOK.md) for exact attributions, command sources, and safety notes. The six-image Debian/GNOME, LibreOffice, Krita, GIMP, and Inkscape reference pack is [published here](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-linux-reference-images-v1), with per-image license records (1,457,349 bytes; SHA-256: `72da7b6a19274f7562c5dcecb322c500aa0446a0666b11d009399029a1ceaa32`).

</details>

The target art direction is a consistent anime look across every character and location: expressive facial animation, soft cel shading, controlled outlines, coherent lighting, cinematic 16:9 framing, stable school uniforms, and readable dialogue presentation.

### Character identity rules

| Character | Story identity |
|---|---|
| Shila | Komputek student, popular creator, and lead character facing a privacy incident |
| Realsifo | Computer-savvy classmate who gives practical help |
| Silvia | Careful friend interested in digital security |
| Handoko | Humorous classmate who likes trying new software |
| Idol Penguin | A purpose-built penguin mascot for the digital-freedom campaign |

**Consistency is a production requirement.** The 300 currently published VRM models are generic CC0 base models, not finished canonical character designs. Choose and approve one model identity for each lead, then lock its source hash, face, hair, outfit, rig, scale, materials, animations, and voice. Do not swap the lead models between scenes. Idol Penguin must be a separate penguin model, not a humanoid VRM.

Read the [Character and Visual Bible](docs/CHARACTER_AND_VISUAL_BIBLE.md).

## Ten-stage production roadmap

The full acceptance criteria are documented in [docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md](docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md).

1. Lock the 24-part English story, terminology, subtitle style, and player experience.
2. Approve canonical anime character sheets and consistent VRM/model identities.
3. Curate and expand licensed 3D, image, music, SFX, voice, font, and UI libraries.
4. Build the school, classroom, computer lab, home, studio, auditorium, FOSS booth, and rooftop scenes.
5. Implement the 3D visual-novel runtime: dialogue, choices, backlog, saves, settings, and scene transitions.
6. Add expressive character animation, facial expressions, lip-sync, and cinematic camera direction.
7. Integrate a consistent English voice cast, emotional soundtrack, ambience, foley, and UI sounds.
8. Add accurate GNU/Linux learning scenes with genuine documentation and safe simulated terminal exercises.
9. Test story continuity, visual consistency, accessibility, offline operation, performance, and Debian/Linux builds.
10. Publish reproducible offline builds with a complete per-file license inventory, credits, hashes, and release validation.

## Current asset libraries

### Published 3D avatars

- **300 generic CC0 VRM base avatars** from the Open Source Avatars / Polygonal-Mind 100Avatars R1/R2/R3 collections.
- [R1 — 100 models](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1)
- [R2 + R3 — 200 models](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1)
- [Additional community VRMs — 18 individually validated models](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-community-vrm-v1)
- Registry: https://github.com/ToxSam/open-source-avatars

The 974-entry community candidate registry did not become a 974-model release: only 18 models passed file retrieval/VRM validation in the latest published package; 956 retrievals failed at IPFS gateways with HTTP 429. These 318 released models (300 core + 18 community) are generic candidate bases, not final character identities. Each lead still needs a reviewed, locked model and consistent styling, rig, expressions, animations, and voice. Idol Penguin must be a separate penguin model.

### Published 3D environments and HDR backgrounds

- [Kenney modular 3D environment bank](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-kenney-3d-environments-v1.zip) — 1,133 indexed assets, including 168 GLB models.
- [Poly Haven 360° HDR background bank](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-polyhaven-360-backgrounds-v1.zip) — 56 CC0 panoramas.
- [Combined release and asset index](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/vtuber-backgrounds-v1)

These are reusable modular assets and lighting/background resources, not fully assembled anime school levels. Scene construction, camera layout, collision, lighting, and character blocking remain production tasks.

### Voice models

- [English offline Piper voice pack](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1)
- Includes US English LibriTTS-R and UK English VCTK voice model families, configurations, model cards, and attribution notes.

The pack contains English models only. Voice selection, character-to-speaker mapping, playback, mixing, subtitles, lip-sync, and offline runtime integration remain to be implemented and tested. Dataset conditions in each MODEL_CARD must stay with the model files.

### CC0 sound effects and music

**151 Kenney CC0 UI/interface sound effects have been downloaded, verified, and published.** The package includes 100 Interface Sounds files and 51 OGG files in the pinned UI Audio source directory (the official landing page currently advertises 50 UI Audio files, so the count discrepancy is documented in the asset catalog), original CC0 license notices, a source commit pin, and per-file SHA-256 manifest.

- [Download the 151-file CC0 audio package](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-audio-cc0-v1/realsifo-diary-cc0-audio-v1.zip)
- [Audio release and manifest notes](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-audio-cc0-v1)

For full-length background music, the creator's [Abstraction / Tallbeard Studios Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle) advertises 200+ seamless CC0 tracks for game use. Its license and collection have been checked, but the music archive itself has not yet been downloaded or included in this repository. It needs file-level manifest hashes and listening/loop review before packaging. Additional Kenney sound packs remain candidates, not published assets.

No NCS track is bundled: NCS is not a CC license and its game/media permissions require separate licensing. See [assets/AUDIO_ASSET_CATALOG.md](assets/AUDIO_ASSET_CATALOG.md) and [docs/THIRD_PARTY_ASSET_LICENSES.md](docs/THIRD_PARTY_ASSET_LICENSES.md).

## GNU/Linux accuracy

The story's technical content must use authentic GNU/Linux commands and factual explanations. The project distinguishes GNU Coreutils, Bash builtins, procps, util-linux, iproute2, systemd, and Debian APT rather than claiming that every terminal command is a GNU command.

Verified example commands for a **simulated, read-only in-game terminal** include:

- `pwd`, `ls -lah`, `uname -srmo`, `cat /etc/os-release`
- `df -h`, `free -h`, `lsblk -f`
- `ip -brief address`, `systemctl --failed`
- `journalctl -b -p warning..alert`, `apt search godot`

Official sources and safety explanations are in [docs/GNU_LINUX_SOURCEBOOK.md](docs/GNU_LINUX_SOURCEBOOK.md). Commands must be checked against official manuals. The educational terminal is simulated; the game must not run shell commands, change packages, restart services, modify disks, or touch the player's actual host.

## Licensing and credits

The game does not use one blanket license for everything. Every shipped component keeps its own license.

- **Story:** the supplied script states CC BY-SA 4.0. The English adaptation is also published under CC BY-SA 4.0 with the translation/adaptation noted.
- **Godot Engine (proposed):** MIT. Include copyright and license notices for the engine and inventory any bundled modules/add-ons separately.
- **Blender (authoring tool):** GPL application. Artwork created with Blender is owned/licensed by its creator; it does not automatically become GPL just because Blender was used.
- **VRM base models:** selected Open Source Avatars collections identify their entries as public CC0; keep exact metadata and hashes.
- **Kenney and Poly Haven libraries:** selected source packs / HDRIs are CC0; retain provenance and source notices.
- **Piper voices:** repository-level MIT does not remove the dataset attribution/conditions in each model card; ship those notices with each voice.
- **GNU/Linux screenshots:** the Debian desktop image is CC BY-SA 4.0; the GNOME Terminal archival image is GPL-2.0-or-later. Each has a separate credit and source page.
- **Audio:** select CC0 or CC BY files with exact per-file provenance. Do not bundle NC or ND assets in the default adaptable/distributable game.
- **NCS:** excluded by default. NCS is not CC/CC0; game/media use requires separate permission under NCS terms.

Read [docs/THIRD_PARTY_ASSET_LICENSES.md](docs/THIRD_PARTY_ASSET_LICENSES.md) and [LICENSE-STORY.md](LICENSE-STORY.md). The final release must generate THIRD_PARTY_NOTICES.md from the actual files in the shipped build, not a wish-list. Preserve all upstream license files, model cards, and attribution notices.

## Repository structure

- `story/` — preserved Indonesian source and English game adaptation.
- `assets/` — asset catalogs, provenance, voice/audio information.
- `docs/` — 10-stage plan, character art bible, licensing, GNU/Linux sourcebook, and scene map.
- `tools/` — reproducible acquisition, integrity, and packaging scripts.
- `.github/workflows/` — source checks and asset build/release workflows.

## Development principles

- Keep all user-facing game content in English.
- Preserve the original Indonesian source story without overwriting it.
- Use one approved, immutable character model identity for each recurring lead.
- Keep Idol Penguin a separate mascot model.
- Build 3D stages from licensed modules and scene-specific manifests.
- Download/validate assets during builds, never silently at runtime.
- Keep the finished game usable offline after packaging.
- Use exact license records, file hashes, source URLs, and credits.
- Never call an asset pack or a passing documentation job a finished game.
