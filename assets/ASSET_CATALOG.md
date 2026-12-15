# Asset catalog and provenance

This catalog distinguishes source listings, published files, and game-integrated assets. A downloaded or published pack is not automatically ready to use in a scene.

## 3D VTuber base models — 300 published, generic

| Bank | Count | Source / license | Status |
|---|---:|---|---|
| 100Avatars R1 | 100 VRM | Polygonal-Mind; public CC0 in Open Source Avatars registry | Published |
| 100Avatars R2 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| 100Avatars R3 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| Additional community candidates | 974 registry entries | Five public CC0 collections; each exact VRM file requires validation | Only 18 validated/published so far; 956 failed retrieval due IPFS gateway HTTP 429 |

Releases:
- R1: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1
- R2 + R3: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1
- Additional community models (18 validated): https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-community-vrm-v1
- Additional community models direct ZIP: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-community-vrm-v1/realsifo-diary-community-cc0-vrm-part-01.zip
- R2 + R3 direct ZIP: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-vrm-r2-r3-v1/realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip

R2 + R3 package: 408,994,392 bytes. SHA-256: eab6050cc59a849183e63e1578ecc0648414140531e26d4d037125bc8e13014f.

Registry: https://github.com/ToxSam/open-source-avatars

**Character consistency notice:** the 300 original VRMs and 18 additional community VRMs are generic base models. They are not approved canonical likenesses of Shila, Realsifo, Silvia, Handoko, or Idol Penguin. Lock and style one stable model per lead after reviewing source metadata, file hashes, rig, face, hair, outfit, proportions, animation compatibility, and license. Build Idol Penguin as a separate penguin mascot. Do not count the remaining 956 community candidates until retrieval and VRM validation succeed.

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

## CC0 UI audio and sound effects — 151 published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-audio-cc0-v1

Direct package: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-audio-cc0-v1/realsifo-diary-cc0-audio-v1.zip

- 151 OGG UI and interface SFX from Kenney Interface Sounds (100) and Kenney UI Audio (51).
- License: CC0 1.0; each source pack's original upstream license notice is included.
- Package size: 1,085,526 bytes.
- Package SHA-256: 43658033e135f51cc4baae08b6bee0ece11359f0b2b3506eea79ca6191c201f6.
- Upstream source: https://github.com/GeorgeQLe/assets-sfx-ui at pinned commit 760afd035e8fc3cd7fb5bc58d49a967649875e3e.
- Workflow run: https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49628209272.

The pack has passed download, ZIP validation, safe extraction, and per-file SHA-256 inventory. It is not yet selected into scene cue sheets, mixed, or integrated into the game runtime.

## Full-length CC0 music — external source identified, not yet packaged

[Abstraction / Tallbeard Studios — FREE Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle) advertises more than 200 seamless game music loops under CC0. The creator's source page permits commercial/noncommercial use and modifications; optional credit is “Abstraction” with the source page or https://abstractionmusic.com/.

The itch page lists several archive files, including 2026 Q2/Q3, older/pre-2023, chiptune, and quarterly collections. The license is verified from the creator's page, but the music archives have **not** been downloaded, hashed, or added to this repository's release. They must be acquired from the creator's download flow, unpacked, audited, listened to, and cataloged file by file before use.

See assets/AUDIO_ASSET_CATALOG.md for the exact status and planned emotional music cues.

## GNU/Linux and Free Software reference images — six published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-linux-reference-images-v1

Direct package: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-linux-reference-images-v1/realsifo-diary-linux-reference-images-v1.zip

Six original Wikimedia Commons screenshots were downloaded, validated, packaged, and published:
- Debian 11 with GNOME desktop — Граймс — CC BY-SA 4.0.
- GNOME Terminal archival screenshot — The GNOME Project / Commons author record — GPL-2.0-or-later.
- LibreOffice Writer, Calc, Impress and Draw — The Document Foundation — GPL-2.0-or-later.
- Krita screenshot — KDE — GPL-3.0-or-later.
- GIMP screenshot — HeWhoE — CC BY-SA 3.0 selected from the alternative license choices shown on Commons.
- Inkscape User Interface — Vwanweb — CC BY-SA 4.0.

Package size: **1,457,349 bytes**. SHA-256: `72da7b6a19274f7562c5dcecb322c500aa0446a0666b11d009399029a1ceaa32`. Final six-thumbnail build run: https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49631338320. Workflow run: https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49630309448.

The archive contains a per-image manifest with source page/URL, creator, date, license, required credit, file size, and SHA-256. These are genuine archival references, not generated terminal mockups or current captures of the user's machine. The GNOME Terminal image contains an old root shell session and must not be used to teach routine root-shell practice.

## GNU/Linux software and commands

The educational sourcebook lists authentic GNU Coreutils, Bash, procps, util-linux, iproute2, systemd, and Debian APT command examples with official manual links. The in-game terminal is a safe simulation. The game must not execute host commands or modify the player's machine.

## License and build rules

1. Recheck exact upstream file/license metadata at download and release time.
2. Keep upstream README, license, model card, attribution, registry metadata, and source URL.
3. Record SHA-256 for every downloaded and shipped file.
4. Publish binary packs as GitHub Release assets, not Git history.
5. Do not include files with unknown licenses.
6. Exclude NC/ND works from the default distributable/adaptable game.
7. Do not bundle NCS unless a separate game/media license is obtained in writing.
8. A downloaded model, image, or sound is not automatically game-ready or character-approved.
9. Generate final third-party notices from the exact shipped files only.
