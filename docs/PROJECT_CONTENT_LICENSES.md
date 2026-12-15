# IDOL PINGUIN — Project Content License Matrix

This matrix separates the license of every category. It does not override the exact upstream license attached to a third-party file.

| Component | License | Scope and required handling |
|---|---|---|
| Original browser runtime, CSS, Python build/check tools, and project workflows | MIT — see [LICENSE-CODE.md](../LICENSE-CODE.md) | Preserve the MIT notice when redistributing substantial portions. |
| Original procedural character mesh definitions, scene geometry, and authored visual design | CC BY-SA 4.0 | Credit IDOL PINGUIN contributors, link the license, state changes, and share adaptations under CC BY-SA 4.0. |
| English 24-page story adaptation | CC BY-SA 4.0 | Mark as a translation/adaptation, preserve source credit where known, link the license, and apply ShareAlike to adapted story text. |
| Original procedural music composition / synthesized game cues | CC BY-SA 4.0 | Project-created patterns; no third-party recording is embedded. Attribute IDOL PINGUIN contributors and share adaptations alike. |
| Three.js r160 | MIT | The exact upstream notice is packaged as assets/vendor/THREE-LICENSE.txt. |
| Kenney 151 UI/interface sound effects | CC0 1.0 Universal | No attribution is required by CC0, but the ZIP retains source notices, pinned source commit, original filenames, and per-file SHA-256. |
| Debian 11 GNOME screenshot | CC BY-SA 4.0 | Credit Граймс, link source file page and license, and indicate modifications. |
| GNOME Terminal archival screenshot | GPL-2.0-or-later | Preserve the applicable GPL notice and source page. Do not treat the historical root-shell image as a best-practice tutorial. |
| LibreOffice screenshot | GPL-2.0-or-later | Credit The Document Foundation and preserve the GPL notice and source page. |
| Krita screenshot | GPL-3.0-or-later | Credit KDE and preserve the GPL notice and source page. |
| GIMP screenshot | CC BY-SA 3.0 | The project selects the CC BY-SA 3.0 option displayed on Wikimedia Commons; credit HeWhoE, link the file page/license, and identify modifications. |
| Inkscape screenshot | CC BY-SA 4.0 | Credit Vwanweb, link the file page/license, and identify modifications. |
| Candidate VRM libraries | CC0 per upstream selected project | Separate release libraries. Retain exact registry metadata/hash and do not assign a candidate to a named lead until model-lock approval. |
| Kenney modular environment library | CC0 per included source pack | Preserve each pack's original notice, source pin, and hashes. These models are not automatically final in-game levels. |
| Poly Haven HDRI bank | CC0 | Preserve source and hashes as provenance even though CC0 does not require attribution. |
| Piper ONNX voices | Repository MIT plus dataset-specific model-card/voice-data terms | Retain each model card, matching config, and dataset attribution/conditions. Do not treat the repository MIT license as overriding a dataset license. This pack is separate from the current browser ZIP. |
| NCS recordings | Not Creative Commons | Excluded. Game/media use requires a separately granted license under NCS terms. |

## CC license families used by this project

- **CC0 1.0:** a public-domain dedication/waiver to the extent possible under law. It is the most permissive option in this library, but provenance is still recorded.
- **CC BY 4.0:** allows sharing and adaptation, including commercial use, when the user gives appropriate credit, links the license, and identifies changes.
- **CC BY-SA 4.0:** allows sharing and adaptation, including commercial use, with attribution and the requirement to distribute adaptations under the same or a compatible ShareAlike license.
- **CC BY-NC / CC BY-NC-SA:** impose a NonCommercial restriction. They are excluded from the default game archive.
- **CC BY-ND / CC BY-NC-ND:** impose a NoDerivatives restriction. They are excluded from the default game archive because visual/audio integration can involve adaptation.

The legal code, not a short label or a search snippet, controls. Check each source file page at release time. Additional rights such as privacy, publicity, trademarks, and likeness permissions may exist outside a copyright license.

## NCS policy

NCS is not CC0, public domain, or a Creative Commons license. Its standard independent-creator permission is limited to the creator's own videos and streams on supported platforms. Games and other media outside those permissions require a separate NCS license. A credit line does not replace that permission. No NCS recording is included in the offline game ZIP.

Official sources:
- [NCS Usage Policy](https://ncs.io/usage-policy)
- [NCS formal Terms](https://ncs.io/usage-policy/terms)

## Offline package evidence

The current offline preview contains:
- Local Three.js r160 bundle plus MIT notice.
- 151 Kenney CC0 OGG sound effects plus per-file hashes and upstream CC0 notices.
- Six Wikimedia Commons reference screenshots plus a per-image manifest containing title, creator, source page, license, credit, size, and SHA-256.
- Project-created 3D meshes, stage geometry, CSS/UI, and procedural music composition.
- English story adaptation and supporting source/credit documents.

The separate VRM, environment, HDRI, and Piper libraries are not silently folded into this browser ZIP. They remain separate resources until model selection, runtime integration, and license checks are completed.
