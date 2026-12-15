# Asset catalog and provenance

## 3D VTuber base models — 300 published

| Bank | Count | Source / license | Status |
|---|---:|---|---|
| 100Avatars R1 | 100 VRM | Polygonal-Mind; public CC0 in Open Source Avatars registry | Published |
| 100Avatars R2 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| 100Avatars R3 | 100 VRM | Polygonal-Mind; public CC0 in registry | Published |
| Community collections | 974 registry entries | Five public CC0 collections; validate every individual VRM file | Additional acquisition workflow in progress; not counted in the 300 |

Public releases:
- R1 (100 models): https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1
- R2 + R3 (200 models): https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1

Direct R2 + R3 download:
https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-vrm-r2-r3-v1/realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip

R2 + R3 package: 408,994,392 bytes. SHA-256: eab6050cc59a849183e63e1578ecc0648414140531e26d4d037125bc8e13014f.

Registry: https://github.com/ToxSam/open-source-avatars

The R1–R3 series provides 300 numbered generic base avatars. Community models remain a separate bank; preserve original registry name, source URL, traits, license metadata, and per-model SHA-256 hashes.

## 3D backgrounds and environments — published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/vtuber-backgrounds-v1

| Package | Contents | Size | SHA-256 |
|---|---|---:|---|
| Kenney modular environment bank | 1,133 indexed assets, including 168 GLB models, plus upstream licenses | 13,687,397 bytes | 6b30d8905092e1ffd1b777f6161f4a3f846edb73518e14bbbcde73b12cdd571c |
| Poly Haven 360-degree background bank | 56 equirectangular Radiance HDR panoramas, manifest and previews | 78,177,923 bytes | cdbefcfded3c7a4a1e71884a19d8bdd1c2fa4551b2957c84e639dd1a1f6d2e7f |

Direct downloads:
- Kenney: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-kenney-3d-environments-v1.zip
- Poly Haven: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-polyhaven-360-backgrounds-v1.zip

Kenney source: https://github.com/GeorgeQLe/assets-3d-medieval  
Pinned source commit: ce28cabc1229b4c0a9ac24a6d2e7704c70fc486a  
Poly Haven catalog: https://polyhaven.com/hdris

Kenney assets are from five source packs reported as CC0 by the upstream collection. The ZIP retains the original upstream README, manifest, tags, and per-pack LICENSES directory. Poly Haven assets are CC0 1.0; each downloaded HDR was checked against the official API MD5 and SHA-256 was recorded in the generated manifest.

These are source libraries, not complete scene presets. Build game stages for the Komputek campus, classrooms, computer lab, home/network spaces, studio, event hall, rooftop, and community booth.

## English Piper voice models — published

Release: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1

- Package: realsifo-diary-english-piper-voices-v1.zip
- Size: 144,067,122 bytes
- GitHub asset SHA-256: ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd
- Models: en_US-libritts_r-medium (904 speakers) and en_GB-vctk-medium (109 speakers)
- Includes ONNX weights, JSON configurations, MODEL_CARD files and attribution notes.

Direct download:
https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-english-voices-v1/realsifo-diary-english-piper-voices-v1.zip

The Piper model repository reports MIT. Preserve the model cards and their LibriTTS-R/VCTK dataset attribution and terms. These are English models only; the primary story file is Indonesian, so do not claim Indonesian TTS is included.

## License and build rules

1. Recheck upstream license/public metadata during acquisition.
2. Keep upstream readmes, per-pack licenses, model cards, registry metadata, source links, and checksums.
3. Publish binary asset banks as GitHub Release assets, not Git blobs.
4. A model being in a ZIP does not mean it has been imported into the game or assigned to a story character.
5. Do not label generic avatars as Shila, Realsifo, Silvia, Handoko, or Idol Pinguin until a character design review approves the match.
