# CC0 Audio Asset Acquisition Catalog

## Purpose
This catalog identifies a curated starter sound library for IDOL PINGUIN. The page-advertised counts below are not the same as downloaded, inspected, or game-integrated file counts. The build workflow will calculate the true extracted audio file count and write archive/per-file SHA-256 hashes into its package manifest.

| Official Kenney pack | Page-advertised assets | Recommended use | Official page |
|---|---:|---|---|
| UI Audio | 50 | Menu focus, selection, save/load, UI feedback | https://kenney.nl/assets/ui-audio |
| Interface Sounds | 100 | Notifications, messages, device UI | https://kenney.nl/assets/interface-sounds |
| Impact Sounds | 130 | Doors, props, foley, transitions | https://kenney.nl/assets/impact-sounds |
| Sci-Fi Sounds | 70 | Digital intrusion mood, network demos, data cues | https://kenney.nl/assets/sci-fi-sounds |
| Digital Audio | 60 | Computer beeps and technical interactions | https://kenney.nl/assets/digital-audio |
| Music Jingles | 85 | Short chapter stingers, mascot cues, achievements | https://kenney.nl/assets/music-jingles |
| RPG Audio | 50 | Environmental details, footsteps and interactions where present | https://kenney.nl/assets/rpg-audio |
| **Total advertised on source pages** | **545** | Starter sound collection | Must be verified by archive build |

The official Kenney pack pages identify these assets as Creative Commons CC0. The release builder keeps upstream README/license notices and creates an exact archive/per-file SHA-256 inventory. CC0 does not generally require attribution, but this project preserves source provenance and optional credits.

## Pinned official archive URLs
- UI Audio: https://kenney.nl/media/pages/assets/ui-audio/490d233f68-1677590494/kenney_ui-audio.zip
- Interface Sounds: https://kenney.nl/media/pages/assets/interface-sounds/fa43c1dd4d-1677589452/kenney_interface-sounds.zip
- Impact Sounds: https://kenney.nl/media/pages/assets/impact-sounds/87b4ddecda-1677589768/kenney_impact-sounds.zip
- Sci-Fi Sounds: https://kenney.nl/media/pages/assets/sci-fi-sounds/6b296f9ecf-1677589334/kenney_sci-fi-sounds.zip
- Digital Audio: https://kenney.nl/media/pages/assets/digital-audio/216eac4753-1677590265/kenney_digital-audio.zip
- RPG Audio: https://kenney.nl/media/pages/assets/rpg-audio/8e99002d76-1677590336/kenney_rpg-audio.zip
- Music Jingles: https://kenney.nl/media/pages/assets/music-jingles/f37e530b9e-1677590399/kenney_music-jingles.zip

## Music direction and sustained soundtrack gap
The Music Jingles pack is for short stingers, not a complete emotional soundtrack. The score still needs longer, cleanly looping CC0 or CC BY compositions for: school morning, friendship, privacy tension, investigation, creative montage, reflective rooftop sunset, and the uplifting Idol Penguin finale. Each exact music file must have an item-level source page, creator, license version, attribution text where required, modifications note, and SHA-256. A collection badge alone is not sufficient where item-level terms differ.

## NCS policy
No NCS track is included. NCS is not a Creative Commons license. Standard NCS free permission does not grant blanket game redistribution rights; games and other media outside the specified video/stream platforms require a separate license. A credit line is not a substitute for a game/media license.
See https://ncs.io/usage-policy/terms and docs/THIRD_PARTY_ASSET_LICENSES.md.

## Runtime integration is a separate gate
A successful source-pack build does not mean those sounds are integrated into the game. Later integration must assign stable cue IDs, scene/event names, mixer buses (music, ambience, voice, UI, foley), loop/one-shot behavior, loudness targets, ducking rules, and final source hashes. Curate a coherent selection; do not use every downloaded sound indiscriminately.
