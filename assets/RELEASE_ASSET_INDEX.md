# Permanent asset inventory — IDOL PINGUIN: ZERO TRACE

This index records the binary assets already published under this repository's GitHub Releases. Large binary packs intentionally live in Releases rather than Git history; the source code, manifests, provenance notes and this index live in the branch.

**Repository:** https://github.com/realsifocopypaste333/realsifo-diary-game  
**Working branch:** `anonymous-code-inspired-rebuild`  
**Audit date:** 2026-12-16

## Published binary asset packs

| Asset pack | Contents | Release asset | Size (bytes) | SHA-256 |
|---|---|---|---:|---|
| Generic VRM base bank R1 | 100 Polygonal-Mind CC0 VRM models | [realsifo-diary-cc0-vrm-avatars-r1-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-vrm-r1-v1/realsifo-diary-cc0-vrm-avatars-r1-v1.zip) | 57,803,566 | See archive manifest |
| Generic VRM base bank R2 + R3 | 200 Polygonal-Mind CC0 VRM models, numbers 101–300 | [realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-vrm-r2-r3-v1/realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip) | 408,994,392 | `eab6050cc59a849183e63e1578ecc0648414140531e26d4d037125bc8e13014f` |
| Community VRM bank | 18 additional validated CC0 VRM candidates; 956 other registry candidates are not counted because retrieval failed | [realsifo-diary-community-cc0-vrm-part-01.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-community-vrm-v1/realsifo-diary-community-cc0-vrm-part-01.zip) | 101,222,105 | See release manifest |
| High-detail anime VRM preview | Four original LBG VRM files (Kael, Lyra, Nova, Shade), local viewer, model hashes, licenses and notices | [IDOL-PINGUIN-OFFLINE.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/idol-penguin-offline-preview-v1/IDOL-PINGUIN-OFFLINE.zip) | 113,457,521 | `1df6a095cd857bdcb80f64c9acc2a91873d9993e8df2efe4947f0ba0bfa41a54` (release asset digest; internal `ASSET-MANIFEST.json` also records per-file hashes) |
| Modular 3D environment bank | 1,133 indexed Kenney assets, including 168 GLB models and upstream notices | [realsifo-diary-kenney-3d-environments-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-kenney-3d-environments-v1.zip) | 13,687,397 | `6b30d8905092e1ffd1b777f6161f4a3f846edb73518e14bbbcde73b12cdd571c` |
| Poly Haven HDRI bank | 56 equirectangular 360-degree HDR panoramas | [realsifo-diary-polyhaven-360-backgrounds-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/vtuber-backgrounds-v1/realsifo-diary-polyhaven-360-backgrounds-v1.zip) | 78,177,923 | `cdbefcfded3c7a4a1e71884a19d8bdd1c2fa4551b2957c84e639dd1a1f6d2e7f` |
| English Piper voices | LibriTTS-R (904 speakers) and VCTK (109 speakers), configs, model cards and notices | [realsifo-diary-english-piper-voices-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-english-voices-v1/realsifo-diary-english-piper-voices-v1.zip) | 144,067,122 | `ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd` |
| CC0 UI audio | 151 OGG interface and UI sound effects, license notices and per-file hashes | [realsifo-diary-cc0-audio-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-audio-cc0-v1/realsifo-diary-cc0-audio-v1.zip) | 1,085,526 | `43658033e135f51cc4baae08b6bee0ece11359f0b2b3506eea79ca6191c201f6` |
| GNU/Linux reference images | Six original reference screenshots with source, license and attribution manifests | [realsifo-diary-linux-reference-images-v1.zip](https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-linux-reference-images-v1/realsifo-diary-linux-reference-images-v1.zip) | 1,457,349 | `72da7b6a19274f7562c5dcecb322c500aa0446a0666b11d009399029a1ceaa32` |

The separate release pages are indexed in [assets/ASSET_CATALOG.md](ASSET_CATALOG.md) and [assets/AUDIO_ASSET_CATALOG.md](AUDIO_ASSET_CATALOG.md). The 4-model preview package also contains the exact VRM binaries and an internal per-file manifest; it is a persistent Release asset, not only a temporary Actions artifact.

## Not yet acquired — do not claim these are stored

- The separate King Penguin GLB candidate (CC BY 4.0) has a source and license record, but no verified project copy has been published yet.
- The Abstraction/Tallbeard CC0 full-length music archives have been identified but have not been downloaded, hashed, auditioned or published.
- Additional Kenney audio collections beyond the published 151-file UI pack have not been acquired.
- 956 community VRM registry candidates were not validated because their retrieval failed; they are not included in the 18-model published community pack.

## Model-use and storage rules

1. Reuse the assets already published in this repository before sourcing or downloading another model.
2. Do not silently assign a generic base VRM to Shila, Realsifo, Silvia or Handoko. Every lead needs an exact model hash, source, license and visual/rig review.
3. Keep the four LBG models as candidates until the five-character art direction and cross-scene review are approved. The four working preview entries are not final character approvals.
4. Keep Idol Penguin as a separate penguin-species model; do not substitute a humanoid VRM.
5. Keep large binary archives in GitHub Releases, with manifests/checksums/provenance indexed in the Git branch. Do not inflate Git history with hundreds of MB of ZIP archives.
6. Do not download another copy of a model already present in these release packages unless its local verified cache is missing or corrupt.

## Verification record

This inventory was checked against the repository Releases API on 2026-12-16. Asset sizes and known SHA-256 values above come from the repository's asset catalog and release records. Per-model checksums remain in the source archives' manifests; unknown archive hashes are deliberately not guessed.
