# Realsifo Diary Game

**Public repository — primary story: IDOL PINGUIN**

A story-driven school-life, technology, privacy, friendship, and Free Software game. The supplied 24-page comic script **IDOL PINGUIN: Petualangan Shila Menjaga Privasi dan Mengenalkan Perangkat Lunak Bebas** is the canonical main story for this repository.

The story and character direction are independent of the earlier Golok Naga / wuxia prototype. The 3D assets are reusable generic character and environment resources so the story can be changed and expanded later.

## Main story

- Canonical story: story/MAIN_STORY_IDOL_PINGUIN_ID.md
- Language of supplied source: Indonesian
- Length: 24 pages
- Genre: school manga, technology, and friendship
- Lead: Shila
- Supporting cast: Realsifo, Silvia, and Handoko
- Main themes: privacy, safe account practices, digital security, GNU/Linux, Free Software, FOSS, creative tools, communication, self-hosted services, and community education
- The supplied closing note proposes Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0). Preserve attribution and share-alike conditions when redistributing the story.

The source story is preserved as supplied. Future adaptation, localization, dialogue editing, additional quests, and endings should be tracked as separate revisions; do not silently replace the canonical source.

## Asset bank

This repository is set up to acquire and publish the following reusable asset collections into public GitHub Releases:

- 300 numbered generic CC0 VRM avatars from Polygonal-Mind 100Avatars R1/R2/R3 (100 R1 + 200 R2/R3), published in two public releases.
- 1,133 indexed modular 3D environment assets from five Kenney collections, including 168 GLB files (published).
- 56 CC0 Poly Haven 360-degree HDR environment panoramas (published).
- English Piper LibriTTS-R and VCTK voice models, with model cards, dataset attribution, and source checksums preserved (published).
- Additional public CC0 community VRM collections when the individual files pass VRM validation and package checks (acquisition running).

See assets/ASSET_CATALOG.md for status, sources, licensing, and download links. Binary packs are published as GitHub Release assets rather than committed to Git history.

### Published asset releases

- 100 CC0 VRM base avatars (R1): https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r1-v1
- 200 CC0 VRM base avatars (R2 + R3): https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-vrm-r2-r3-v1
- 3D environments and 360-degree backgrounds: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/vtuber-backgrounds-v1
- English Piper voice pack: https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-english-voices-v1

## Canonical characters

| Character | Story role |
|---|---|
| Shila | Komputek student, popular creator, and lead character facing a privacy problem |
| Realsifo | Classmate with strong computer skills who helps Shila |
| Silvia | Careful friend with an interest in digital security |
| Handoko | Humorous classmate who likes trying new software |
| Idol Pinguin | Penguin mascot / visual symbol of the group's digital freedom campaign |

Generic VRM models are only base models. They must not be presented as canonical likenesses until individually selected, styled, and approved for the relevant character.

## Current scope

This repository currently stores the main story and the reproducible asset-acquisition pipeline. It is not yet a finished playable game. A game runtime, scene selector, character importer, animation controller, dialogue system, audio playback, and offline bundling need to be implemented and tested.

## License and attribution

- Main story: the supplied script states CC BY-SA 4.0 International. See LICENSE-STORY.md.
- 100Avatars R1/R2/R3 and eligible community avatar collections: only acquire and redistribute entries when the upstream registry explicitly reports public CC0.
- Kenney environment assets: preserve upstream pack licenses and attribution files inside the package; the selected upstream collection reports CC0 for the included Kenney packs.
- Poly Haven HDRIs: CC0 1.0; retain source URLs and generated checksums.
- Piper models: preserve the model cards and configuration files. The model repository is MIT, and the LibriTTS-R/VCTK dataset attribution and terms must be retained as stated in those model cards.
- Every asset bank must include its manifest, exact source URLs, and integrity hashes.

Do not remove upstream license notices or misrepresent generic assets as original character artwork.

## Repository structure

- story/ — canonical story source and later adaptations.
- assets/ — asset catalogs, provenance, and licensing notes.
- tools/ — reproducible download, validation, and packaging scripts.
- .github/workflows/ — asset build and public release automation.
- docs/ — project direction, character, and integration plans.

## Build principle

Download and prepare assets during a build, never at runtime. The finished game should work offline after all required libraries, models, backgrounds, fonts, audio, and voice models are bundled and tested.
