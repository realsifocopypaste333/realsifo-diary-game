# Asset catalog and provenance

This catalog separates published files, source candidates, and assets that are actually integrated into the game. Downloading or publishing a pack does not mean the game runtime uses it.

## 3D VTuber base models — 300 published, generic

| Bank | Count | Source / license | Status |
|---|---:|---|---|
| 100Avatars R1 | 100 VRM | Polygonal-Mind; public CC0 in Open Source Avatars registry | Published |
| 100Avatars R2 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| 100Avatars R3 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| Community collections | 974 registry entries | Five public CC0 collections; validate every individual VRM file | Acquisition workflow; not counted in the 300 |

Releases:
- R1: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1
- R2 + R3: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1
- R2 + R3 direct ZIP: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-vrm-r2-r3-v1/realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip

R2 + R3 package: 408,994,392 bytes. SHA-256: eab6050cc59a849183e63e1578ecc0648414140531e26d4d037125bc8e13014f.

Registry: https://github.com/ToxSam/open-source-avatars

**Character consistency notice:** the 300 VRMs are generic base models. They are not approved canonical likenesses of Shila, Realsifo, Silvia, Handoko, or Idol Penguin. Lock and style one stable model per lead after reviewing source metadata, file hashes, rig, face, hair, outfit, proportions, animation compatibility, and license. Build Idol Penguin as a separate penguin mascot.

## 3D backgrounds and modular environments — published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/vtuber-backgrounds-v1

| Package | Contents | Size | SHA-256 |
|---|---|---:|---|
| Kenney modular environment bank | 1,133 indexed assets, including 168 GLB models, plus upstream notices | 13,687,397 bytes | 6b30d8905092e1ffd1b777f6161f4a3f846edb73518e14bbbcde73b12cdd571c |
| Poly Haven 360-degree backgrounds | 56 equirectangular Radiance HDR panoramas, manifest and previews | 78,177,923 bytes | cdbefcfded3c7a4a1e71884a19d8bdd1c2fa4551b2957c84e639dd1a1f6d2e7f |

Direct downloads:
- Kenney environment bank: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-kenney-3d-environments-v1.zip
- Poly Haven HDRIs: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-polyhaven-360-backgrounds-v1.zip

Kenney source collection: https://github.com/GeorgeQLe/assets-3d-medieval  
Pinned source commit: ce28cabc1229b4c0a9ac24a6d2e7704c70fc486a  
Poly Haven catalog: https://polyhaven.com/hdris  
Poly Haven license: https://polyhaven.com/license

The packages are modular models, props, and lighting/background resources, not fully assembled playable anime school environments. Build the campus, classrooms, computer lab, home, workshop, studio, auditorium, community booth, and rooftop using per-scene asset manifests.

## Voice models — English-only pack published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1

- File: realsifo-diary-english-piper-voices-v1.zip
- Size: 144,067,122 bytes
- SHA-256: ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd
- Models: en_US-libritts_r-medium (904 speakers) and en_GB-vctk-medium (109 speakers)
- Includes ONNX weights, JSON configuration, MODEL_CARD files, and attribution notes.
- Pinned source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0

The Piper model repository states MIT. Preserve each matching configuration and model card plus LibriTTS-R/VCTK dataset attribution and terms. These are English voices only. They are not yet integrated into game dialogue playback, lip-sync, or voice mixing.

## Kenney CC0 audio source library — acquisition workflow added

Official source catalog: assets/AUDIO_ASSET_CATALOG.md

| Pack | Page-advertised count | License on official source page | Build status |
|---|---:|---|---|
| UI Audio | 50 | CC0 | Pending archive download and validation |
| Interface Sounds | 100 | CC0 | Pending archive download and validation |
| Impact Sounds | 130 | CC0 | Pending archive download and validation |
| Sci-Fi Sounds | 70 | CC0 | Pending archive download and validation |
| Digital Audio | 60 | CC0 | Pending archive download and validation |
| Music Jingles | 85 | CC0 | Pending archive download and validation |
| RPG Audio | 50 | CC0 | Pending archive download and validation |
| **Total advertised on pages** | **545** | | Not actual verified file count |

The workflow will publish the source pack only after the archives pass ZIP checks, safe extraction, file inventory, and SHA-256 generation. It is a starter SFX/jingle bank, not the final emotional music score, and it is not integrated into the game runtime. Additional full-length music must be checked track-by-track for CC0 or CC BY permission, attribution requirements, adaptation permission, and exact file hash.

Workflow: .github/workflows/cc0-audio-library.yml  
Builder: tools/build_cc0_audio_pack.py

## GNU/Linux reference images

Sourcebook: docs/GNU_LINUX_SOURCEBOOK.md

- Debian 11 with GNOME desktop (2021 archival image): Wikimedia Commons, creator Граймс, CC BY-SA 4.0.
- GNOME Terminal archival screenshot (2007): Wikimedia Commons, Commons file-page author record The GNOME Project, GPL-2.0-or-later; the file history also records Chomwitt.

Builder: tools/build_linux_reference_images.py  
Workflow: .github/workflows/linux-reference-images.yml

These images are authentic archival references, not generated terminal mockups or current screenshots of a user's machine. Credits and per-image licenses must accompany redistribution. The GNOME screenshot contains an old root shell session; do not use it to teach routine root-shell practice.

## GNU/Linux software and commands

The educational sourcebook lists authentic GNU Coreutils, Bash, procps, util-linux, iproute2, systemd, and Debian APT command examples with official manual links. The in-game terminal is a safe simulation. The game must not execute host commands or modify the player's machine.

## License and build rules

1. Recheck the exact upstream file/license metadata at download and release time.
2. Keep upstream README, license, model card, attribution, registry metadata, and source URL.
3. Record SHA-256 for every downloaded and shipped file.
4. Publish binary packs as GitHub Release assets, not Git history.
5. Do not include files with unknown licenses.
6. Exclude NC/ND works from the default distributable/adaptable game.
7. Do not bundle NCS unless a separate game/media license is obtained in writing.
8. A downloaded model or sound is not automatically game-ready or character-approved.
9. Generate final third-party notices from the exact shipped files only.
