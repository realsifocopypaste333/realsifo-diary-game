# IDOL PINGUIN — CC0 Music and Sound Effects Catalog

## Verified and published: 151 Kenney UI sound effects

**Release:** https://github.com/realsifocopypaste333/realsifo-diary-game/releases/tag/realsifo-diary-audio-cc0-v1  
**Direct ZIP:** https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-audio-cc0-v1/realsifo-diary-cc0-audio-v1.zip

| Source pack | Validated OGG files | License | Source page |
|---|---:|---|---|
| Kenney Interface Sounds | 100 | CC0 1.0; original notice included | https://kenney.nl/assets/interface-sounds |
| Kenney UI Audio | 51 OGG files in the pinned mirror's Audio directory | CC0 1.0; original notice included | https://kenney.nl/assets/ui-audio |
| **Published total** | **151** | **CC0 1.0** | |

The current official UI Audio landing page advertises 50 files, while the pinned mirror's Audio directory contains 51 OGG files (a separate root Preview.ogg is excluded). This count mismatch is recorded rather than silently normalized; the release manifest is the exact packaged file inventory. Review the selected files before final scene integration.\n\nThe archive was built from pinned public source commit `760afd035e8fc3cd7fb5bc58d49a967649875e3e` of https://github.com/GeorgeQLe/assets-sfx-ui. The mirror includes the original Kenney license text for both packs. The archive was downloaded, validated as ZIP, safely extracted, and packaged with a SHA-256 manifest for each OGG file and both license notices.

- Package size: **1,085,525 bytes**
- Package SHA-256: `921e93b928cc4cea6f4fcdd32130d21d7ebc354d117cafee51e92e1f53ab3148`
- Upstream source ZIP SHA-256: `7579b0218d856346b94bd3d10f48ffbda3715d003401eb2aa07cdd98fc3ab8e7`
- Asset-builder workflow run: https://github.com/realsifocopypaste333/realsifo-diary-game/actions/runs/49628209272

These are source UI sound effects, not yet selected into scenes, mixed, or integrated into a game runtime. The GitHub Actions package build has passed; playback and mixing quality still require a game build and human review.

## Additional official Kenney CC0 audio collections — sources identified, not acquired here

The following official Kenney pages advertise additional CC0 collections. These counts are source-page listings, not downloaded or verified files for this project.

| Pack | Page-advertised count | Planned use | Status |
|---|---:|---|---|
| Impact Sounds | 130 | Object handling, doors, gentle foley and transitions | Source identified; acquisition not complete |
| Sci-Fi Sounds | 70 | Digital/privacy tension and technology demonstrations | Source identified; acquisition not complete |
| Digital Audio | 60 | Device and interface cues | Source identified; acquisition not complete |
| Music Jingles | 85 | Short chapter stingers and mascot cues | Source identified; acquisition not complete |
| RPG Audio | 50 | Environmental ambience and interaction details | Source identified; acquisition not complete |

The original direct ZIP URLs previously listed for these collections stopped returning valid ZIP archives in the first Actions run. That failed workflow was inspected and the project does **not** count those assets as acquired. The currently published 151-file pack is sourced from a pinned GitHub mirror carrying the original CC0 notices.

## Full-length music library: CC0 source identified, not yet bundled

**[Abstraction / Tallbeard Studios — FREE Music Loop Bundle](https://tallbeard.itch.io/music-loop-bundle)** advertises more than 200 seamless game music loops. Its creator page explicitly says **CC0 / Public Domain**, permits commercial and non-commercial projects, and permits modification. Optional credit is “Abstraction” with a link to the asset page or https://abstractionmusic.com/.

The itch.io page lists downloadable archives including:
- `music-loop-bundle-2026-q2.zip` — 71 MB
- `music-loop-bundle-2026-q3.zip` — 61 MB
- `music-loop-bundle-pre2023.zip` — 142 MB
- `music-loop-bundle-chiptune.zip` — 44 MB
- quarterly 2024, 2025, and 2026 music packs, plus a song browser.

**Status:** the source license and collection description have been checked, but those music ZIP files have not been downloaded, hash-verified, or included in the project's release yet. The player page has a free “No thanks, just take me to the downloads” flow. Add tracks only after retrieving the exact archive from the creator, checking its included files, documenting source/hash/metadata, and making an actual listening/loop suitability review.

The music direction should include:
- Warm school-morning theme.
- Friendship theme.
- Restrained electronic privacy-tension bed.
- Curious investigation/learning loop.
- Creative workshop montage.
- Reflective rooftop sunset theme.
- Uplifting Idol Penguin finale.

Do not assign a generic music title to an emotional cue without listening and editorial approval. Ensure loop boundaries are seamless and dialogue remains intelligible.

## NCS policy

No NCS track is included. NCS is **not** a Creative Commons license. Its standard creator permission is not a blanket game redistribution license; games and media outside the platform-specific video/stream permissions require a separate license from NCS. A credit line alone is insufficient. NCS stays out of the default game package unless a separate written game/media license has been obtained and archived.

Official terms: https://ncs.io/usage-policy/terms

## Runtime integration is a separate gate

A published source pack does not mean its assets are integrated into the game. Later integration must assign stable cue IDs, scene/event names, mixer buses (music, ambience, voice, UI, foley), loop/one-shot behavior, dialogue ducking, peak/loudness limits, and final asset hashes. Select a coherent subset rather than indiscriminately playing every downloaded sound.

## Provenance rule

Preserve the original upstream READMEs and license text. Every shipped music or sound file must have its source page, creator, exact license/version, attribution, modification note, original filename, and SHA-256 in the final generated `THIRD_PARTY_NOTICES.md`.
