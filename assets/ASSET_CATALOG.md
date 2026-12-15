# Asset catalog and provenance

## 3D VTuber base models

| Bank | Count | Source / license | Status in this new public repository |
|---|---:|---|---|
| 100Avatars R1 | 100 VRM | Polygonal-Mind; public CC0 in Open Source Avatars registry | To be acquired into this repository's release |
| 100Avatars R2 | 100 VRM | Polygonal-Mind; public CC0 in registry | To be acquired |
| 100Avatars R3 | 100 VRM | Polygonal-Mind; public CC0 in registry | To be acquired |
| Community collections | 974 registry entries | Five public CC0 collections; validate every individual VRM file | To be acquired; do not count until build passes |

Registry: https://github.com/ToxSam/open-source-avatars

The R1–R3 series provides 300 numbered generic base avatars. Community models must remain a separate bank and retain their original registry name, source URL, traits, license metadata, and SHA-256 hash.

## 3D backgrounds and environments

| Bank | Contents | License/source | Status |
|---|---|---|---|
| Kenney medieval environment bank | 1,133 indexed assets, including 168 GLB models | Five Kenney source packs, upstream-reported CC0; retain original LICENSES/ | To be acquired |
| Poly Haven panorama bank | 56 equirectangular Radiance HDR panoramas | CC0 1.0, Poly Haven API; check MD5 and record SHA-256 | To be acquired |

Kenney source: https://github.com/GeorgeQLe/assets-3d-medieval  
Poly Haven catalog: https://polyhaven.com/hdris

These are source libraries, not completed scene presets. Build usable game stages and connect them to the story's school, classroom, computer lab, home network, studio, school hall, rooftop, and community booth locations.

## English voice models

| Model | Speakers | Dataset | Status |
|---|---:|---|---|
| Piper en_US-libritts_r-medium | 904 | LibriTTS-R | To be acquired |
| Piper en_GB-vctk-medium | 109 | VCTK | To be acquired |

Pinned Piper voices source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0

Preserve each ONNX model, matching JSON, MODEL_CARD, and dataset license/attribution. Pinned ONNX SHA-256:
- LibriTTS-R: 10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195
- VCTK: 4e9fc85ab9009385319fc6bae7f55577f8a2d7ee77fd9159a5500eb6531f41e6

The Piper source repository reports MIT, but the dataset/model cards remain part of the redistribution obligations. Keep model cards and attributions with the public package.

## Rules

1. Publish binary asset banks as release assets, not Git blobs.
2. Recheck upstream license/public metadata during each acquisition.
3. Keep upstream readmes, per-pack licenses, model cards, registry metadata, source links, and checksums.
4. A model being in an archive does not mean it has been imported into the game.
5. Do not label generic avatars as Shila, Realsifo, Silvia, Handoko, or Idol Pinguin until a character design review approves the match.
