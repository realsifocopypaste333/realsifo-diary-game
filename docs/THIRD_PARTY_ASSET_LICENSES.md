# IDOL PINGUIN — Third-Party Software and Asset License Guide

This file explains the license families currently used or being considered. It is not a substitute for the actual license text or legal advice. **The license attached to each individual shipped file is authoritative.** The project must keep a per-file inventory and the original license/attribution material.

## Project licensing model

Do not apply one blanket license to every component. The project contains different kinds of works:
- The supplied story and its English translation/adaptation.
- Original game source code and data schemas.
- The Godot game engine and any add-ons.
- 3D models, textures, HDRIs, images, audio, voices, fonts, and UI icons.
- GNU/Linux screenshots and technical documentation excerpts.
- Build tools and third-party libraries.

Each category keeps its own license and notices.

## Component register

| Component | Source / reference | Reported license | Required handling | Project status |
|---|---|---|---|---|
| Supplied 24-page IDOL PINGUIN story | User-provided script | CC BY-SA 4.0 stated in its closing note | Preserve attribution where known, link the license, identify translation/adaptation, and share adapted story material under CC BY-SA 4.0 | Source preserved |
| English game-script adaptation | `story/MAIN_STORY_IDOL_PINGUIN_EN.md` | CC BY-SA 4.0, following the source direction | Mark as translated/adapted; keep source title/link and attribution record | Added |
| Godot Engine | https://godotengine.org/license/ | MIT | Include the Godot copyright and license notice in redistributed builds; separately inventory bundled third-party engine modules/add-ons | Proposed engine; not yet integrated |
| Blender application | https://www.blender.org/about/license/ | GNU GPL (official releases use GPL-3.0-or-later distribution terms; source is GPL-2.0-or-later by default) | If the Blender application itself is distributed, comply with its GPL source/notice obligations. Artwork created with Blender belongs to its creator and may be licensed separately | Authoring tool candidate |
| Existing generic VRM R1/R2/R3 model banks | https://github.com/ToxSam/open-source-avatars | Registry records selected collections as public CC0 | Keep registry metadata and per-model hashes. Validate every exact file and its current metadata before final game selection. Do not present generic models as canon characters without customization/approval | 300 base models published |
| Existing modular 3D environment bank | Kenney source packs listed in `assets/ASSET_CATALOG.md` | Included source packs reported as CC0 | Preserve original pack README/license files; record exact files and hashes when extracting/importing | 1,133 indexed items published |
| Existing HDRI bank | https://polyhaven.com/en/license | CC0 | No attribution required by the source, but preserve source URL and hash as provenance | 56 HDRIs published |
| Kenney UI/interface sound effects | Kenney UI Audio + Interface Sounds, via pinned source mirror https://github.com/GeorgeQLe/assets-sfx-ui/commit/760afd035e8fc3cd7fb5bc58d49a967649875e3e | CC0 1.0; exact original Kenney license files are included in the package | Preserve both upstream license files, source commit, source archive hash, per-file SHA-256, and credits/provenance manifest | 151 OGG files published; not yet integrated into game runtime |
| Abstraction / Tallbeard Studios game music loops | https://tallbeard.itch.io/music-loop-bundle | CC0 1.0, as stated on creator's page; permits commercial/non-commercial use and modifications | Retain creator's license statement, source link, optional credit “Abstraction”; individually inspect and hash each downloaded music file | Source verified; 200+ loops advertised, archives not yet downloaded or packaged |
| Additional Kenney audio packs | Kenney Impact Sounds, Sci-Fi Sounds, Digital Audio, Music Jingles, RPG Audio | Official source pages state CC0 | Recheck exact pack page/license and safely download the archive before counting files. Keep original license texts. | Source listings identified; not acquired in this release |
| English Piper voice weights | https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0 | Piper repository reports MIT; each model card carries dataset-specific conditions | Preserve each ONNX file, matching JSON, MODEL_CARD, and dataset notices together. Do not treat a repository-level MIT notice as replacing model/dataset conditions | English voice pack published; runtime not integrated |
| Debian 11 GNOME screenshot | https://commons.wikimedia.org/wiki/File:Debian_11_with_GNOME_desktop.png | CC BY-SA 4.0 | Credit creator Граймс; link the file page and CC BY-SA 4.0; mark any crop/overlay; share adapted screenshot under compatible terms | Verified reference |
| GNOME Terminal screenshot | https://commons.wikimedia.org/wiki/File:Screenshot-gnome_terminal.png | GNU GPL version 2 or later, according to Commons file page | Credit The GNOME Project; retain GPL-2.0-or-later notice; review any visible third-party material separately | Verified archival reference |
| LibreOffice Writer/Calc/Impress/Draw screenshot | https://commons.wikimedia.org/wiki/File:LibreOffice_Writer,_Calc,_Impress_and_Draw.png | GNU GPL-2.0-or-later as reported by Commons | Credit The Document Foundation; retain GPL notice and source link | Six-image release published; per-image manifest and credits included |
| Krita screenshot | https://commons.wikimedia.org/wiki/File:Krita_screenshot.png | GNU GPL-3.0-or-later as reported by Commons | Credit KDE; retain GPL notice and source link | Six-image release published; per-image manifest and credits included |
| GIMP screenshot | https://commons.wikimedia.org/wiki/File:GIMP_screenshot.png | CC BY-SA 3.0 Unported (one of the license options displayed by Commons; this project selects that option) | Credit HeWhoE; link the file page and selected CC BY-SA 3.0 legal code; indicate modifications | Six-image release published; per-image manifest and credits included |
| Inkscape UI screenshot | https://commons.wikimedia.org/wiki/File:Inkscape_User_Interface.png | CC BY-SA 4.0 as reported by Commons | Credit Vwanweb; link the file page and CC BY-SA 4.0; indicate modifications | Six-image release published; per-image manifest and credits included |
| Game fonts | To be selected | Prefer SIL Open Font License 1.1 or another clearly redistributable open font license | Bundle the exact font license and copyright text. Do not assume a font is open because it is free to download | Not selected |
| Icons and UI libraries | To be selected | Prefer CC0, MIT, ISC, or Apache-2.0; verify per package | Keep notices and exact versions; replace unlicensed/proprietary logos with original or approved alternatives | Not selected |
| NCS music | https://ncs.io/usage-policy/terms | **Not Creative Commons**; separate NCS terms and permissions | Do not bundle into the game without a separate written license for games/other media | Excluded by default |

## What the Creative Commons terms mean

- **CC0 1.0**: a public-domain dedication/waiver to the greatest extent possible, with a fallback license. It is the easiest CC option for reusable game assets. Retain provenance even where credit is not legally required.
- **CC BY 4.0**: permits sharing and adaptation, including commercial use, if proper attribution, a license link, and modification notice are provided.
- **CC BY-SA 4.0**: permits sharing and adaptation, including commercial use, with attribution and a share-alike obligation for adapted material. The adapted story script is kept under CC BY-SA 4.0.
- **CC BY-NC** and **CC BY-NC-SA**: include a NonCommercial restriction. Exclude from the standard game package because the project may later be sold, monetized, or used in commercial contexts.
- **CC BY-ND** and **CC BY-NC-ND**: include a NoDerivatives restriction. Exclude from assets that will be cropped, retouched, edited, looped, remixed, animated, or otherwise adapted.
- **CC BY-SA / CC BY-NC-SA**: ShareAlike is not the same as NonCommercial. Check every element's terms separately; do not infer that one CC license applies to the whole game.
- Creative Commons deeds are summaries. Review the linked legal code and any additional rights such as trademarks, privacy, publicity, or likeness permissions.

Official license references:
- CC0 1.0: https://creativecommons.org/publicdomain/zero/1.0/
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
- CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
- CC BY-NC 4.0: https://creativecommons.org/licenses/by-nc/4.0/
- CC BY-ND 4.0: https://creativecommons.org/licenses/by-nd/4.0/
- CC BY-NC-SA 4.0: https://creativecommons.org/licenses/by-nc-sa/4.0/
- CC BY-NC-ND 4.0: https://creativecommons.org/licenses/by-nc-nd/4.0/

## Why NCS is not a CC substitute

NCS's Terms of Use (last updated 4 December 2026) say that the standard free permission for an Independent Creator is personal, non-transferable, revocable, and limited to that creator's own videos and streams on listed user-generated-content platforms. The terms say games, film, TV, brands, businesses, and media outside those platforms require a separate license from NCS. Therefore:
- "NoCopyrightSounds" does not mean public domain, CC0, or Creative Commons.
- A credit line alone is not enough to make an NCS track legal in a redistributed game.
- A creator's video permission cannot automatically be passed to a game developer or game purchasers.
- NCS tracks stay out of the default game build unless a written game/media license has been granted and archived.

Official terms: https://ncs.io/usage-policy/terms

## Blender and game artwork

Blender's official FAQ/license page states that artwork made with Blender belongs to the artist and can be used commercially. The Blender application itself remains GPL software. Therefore a .blend file, exported model, render, or animation is not automatically GPL merely because Blender created it; the actual creator's chosen license applies to that artwork. Python scripts that use Blender's Python API have separate GPL implications. Check the official FAQ before distributing Blender add-ons or scripts.

## Required per-file provenance fields

Every redistributable asset must have:
1. Stable asset ID and human-readable title.
2. Asset type and in-game use.
3. Original author/creator and source project.
4. Exact canonical download/source URL and access date.
5. Exact license name, version, and URL.
6. Original filename and archive path.
7. SHA-256 of the downloaded file.
8. Modification status and a short description of changes.
9. Required credit text and where it appears in game credits.
10. Approval status and the reviewer who checked the license.

## Release-blocking rules

- No file with an unknown or missing license.
- No NC or ND asset in the default package.
- No NCS or other platform-restricted music without a signed game/media license.
- No font, icon, shader, plugin, or add-on without its package-level notice.
- Do not strip upstream LICENSE, README, model card, metadata, or attribution files.
- Do not bundle scraped images from search-result thumbnails; retrieve the source file and license page.
- Do not claim legal clearance from a search snippet alone; re-check the final exact file page at release time.
- Generate `THIRD_PARTY_NOTICES.md` from the final shipped manifest, not from a planned source list.
