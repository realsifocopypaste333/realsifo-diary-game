# IDOL PINGUIN: ZERO TRACE — Offline 3D VTuber Preview

This ZIP is a **real, interactive 3D VRM character preview**, not an image gallery and not the earlier procedural-character prototype.

## Open it

1. Extract the ZIP completely.
2. Open `index.html` in Firefox (or another modern desktop browser with WebGL).
3. Choose one of the four included local VRM models.
4. Drag on the 3D stage to rotate, scroll to zoom, and use **FACE CLOSE-UP** to inspect expressions.
5. Try the facial expression and A/I/U/E/O viseme controls.

No web server, CDN, external fonts, internet connection, account, installer, or online TTS service is needed at runtime. The page, VRM models, Three.js, three-vrm loader, thumbnails, and license notices are all included locally.

## What is inside

Four actual rigged VRM binary files from the LBG Studios Cyber-Fantasy Avatar Pack #1:
- Kael Ronin — 129 bones; approximately 38.2k triangles.
- Lyra Archmage — 162 bones; approximately 32.0k triangles.
- Nova Valkyrie — 155 bones; approximately 27.6k triangles.
- Shade Demon — 149 bones; approximately 36.9k triangles.

The embedded VRM files contain a skinned mesh, humanoid skeleton, facial morph targets, textures, and VRM metadata. The preview uses pinned local Three.js and `@pixiv/three-vrm` packages. Each source VRM binary is preserved byte-for-byte in `models/` and also embedded in a local classic JavaScript payload under `models-data/`. The viewer decodes that embedded payload in memory and calls `GLTFLoader.parse()`; it does not use fetch/XHR to open model files. This is specifically to make direct Firefox `file://` loading reliable. The viewer rotates the actual models, exercises their facial expressions, and updates the VRM runtime each frame so supported spring-bone behaviour can run.

## Important casting status

These four are **source-audited model candidates**, not yet the approved canonical cast for Shila, Realsifo, Silvia, Handoko, or Idol Penguin. The source pack has fantasy/cyber accessories and wardrobe themes. The final cast review still needs to decide which base fits each story role, remove or redesign unsuitable accessories, create coherent campus/cyber-thriller clothing, check cross-scene identity, and sign off the model hashes. The preview deliberately does not pretend that the character-to-model mapping is complete.

The current source pack supplies humanoid characters only. Idol Penguin needs its own separately licensed penguin model and must not be represented by a humanoid avatar.

## Source and licensing

The four humanoid models come from [Cyber-Fantasy 3D Avatar Pack #1](https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1), by **sdesharches / LBG Studios**. The pack source page states **CC0 1.0 Universal**. Each VRM file also embeds author `LBG Studios`, `licenseName: CC0`, `commercialUssageName: Allow`, and `allowedUserName: Everyone`. Original per-model `LICENCE.txt` and `FICHE_BOUTIQUE.md` files are retained in `licenses/source/`.

The runtime libraries are pinned:
- Three.js 0.186.0 — MIT.
- `@pixiv/three-vrm` 3.6.1 — MIT.

Their original license texts are included under `licenses/`. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for component-level terms, links, attribution, modifications, archive hash, and per-file hashes. See [ASSET-MANIFEST.json](ASSET-MANIFEST.json) for SHA-256 and model metadata.

## Scope

This ZIP replaces the embarrassing primitive character **preview** with an interactive 3D VTuber model inspection page. It is a model-preview build, not a claim that the complete 24-chapter game, all character wardrobe redesigns, body motion capture, all dialogue TTS, full lip-sync, penguin mascot, or final game runtime is finished. The production game remains under the rebuild plan.
