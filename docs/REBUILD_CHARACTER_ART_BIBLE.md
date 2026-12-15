# IDOL PINGUIN: ZERO TRACE — Rebuild Character Art Bible

This document defines an original visual identity. The broad inspiration is the cinematic cyber-mystery presentation of premium science-fiction visual novels; no ANONYMOUS;CODE character, costume, logo, frame, illustration, UI layout or text is to be copied.

## Global art direction

**Target look:** polished anime 3D character art with high-end VTuber model quality, not low-poly primitive stand-ins. Every principal needs a recognisable silhouette, sculpted face, expressive eyes, layered hair, proper clothing folds, clean materials, a rigged skeleton and a facial-expression system.

- Frame: 16:9 cinematic stage; characters composed for a lower-third subtitle panel without hiding faces or hands.
- Character scale: consistent humanoid height and eye level. The penguin has its own species-appropriate scale and rig.
- Rendering: controlled cel/toon shading with soft PBR response, stable outlines, high quality face/eye materials, restrained bloom and cinematic rim lighting.
- Hair: layered, individually groomed mesh cards/strands with soft highlights and stable alpha sorting; no single primitive sphere or cone as the hair representation.
- Eyes: custom iris/ring/pupil and catchlight layers. Expressions readable at close-up scale.
- Clothing: designed, fitted and rigged as real garment meshes with seams, collar, cuffs, layering and accessories.
- Texture: consistent colour management; 2K face/hair/outfit textures where detail needs them, 1K for secondary props; no enormous uncompressed textures without a documented reason.
- Camera: establish → two-shot → speaker close-up → reaction shot → evidence insert. Camera easing and safe margins are mandatory.
- All final concept and model sheets should include neutral, profile, back, face close-up, five key expressions and a colour swatch.

## Canonical cast identities

These are new design targets for the rebuild. Names and broad story roles are retained; visual details are a newly defined direction and must be reviewed before final 3D model lock.

| ID | Character | Visual identity target | Signature palette / prop | Acting and voice target |
|---|---|---|---|---|
| shila | Shila | Main heroine; confident creator with a vulnerable private side. Long midnight-indigo hair with a teal inner streak, expressive amber eyes, elegant layered modern campus outfit and a small creator wrist device. Silhouette must remain recognisable in long shot. | Midnight indigo, teal, warm coral; compact creator camera / wrist interface. | Expressive, warm, quick-thinking; shifts from unsettled breath to determined clarity. Candidate voice: bright, warm American-English female profile, not locked. |
| realsifo | Realsifo | Systems-minded friend. Distinctive silver/ash hairstyle, precise round eyewear, neat asymmetrical jacket with subtle circuit detailing and a practical shoulder/waist tech pouch. | Graphite, icy cyan, silver; glasses and compact terminal tablet. | Calm, measured, analytical but empathetic. Candidate voice: lower-mid American-English male profile, not locked. |
| silvia | Silvia | Digital-safety researcher and careful observer. Soft lilac/silver bob with a distinct side part, clear blue-violet eyes, structured jacket, layered skirt/trousers and a small notebook/device. | Lavender, midnight blue, pearl; field notebook / security key. | Precise, observant, reassuring; quiet intensity during discoveries. Candidate voice: clear British-English female profile, not locked. |
| handoko | Handoko | Creative tinkerer with comic timing and a sincere protective streak. Chestnut/amber hair with a sculpted layered fringe, warm eyes, bold varsity-inspired outer layer and a distinctive audio gadget. | Warm amber, cream, deep navy; portable audio interface / headphones. | Playful, conversational, changes to grounded sincerity during emotional beats. Candidate voice: lively British-English male profile, not locked. |
| idol_penguin | Idol Penguin | A real stylised penguin mascot, not a humanoid VRM and not a sphere with a beak. Designed body silhouette, wing/hand rigs, expressive eyes, layered scarf/cape or badge, proper feet and a small stage performance set. | Ink navy, ivory, gold, warm orange. | No generated human speech by default. Uses authored short chirps and mascot sound cues; never replaces dialogue. |

## Model specification and quality bar

For each of the five identities:
1. One source model or authored project, exact model version and SHA-256.
2. One canonical approved model export; no runtime random model selection.
3. High-quality humanoid rig or purpose-built penguin rig, clean bone names, stable rest pose and root orientation.
4. Facial expression/blendshape support: neutral, blink, happy, sad, angry, surprised, relaxed, plus viseme set aa, ih, ou, ee, oh.
5. Correct eye gaze, eyelid closure, hair movement, jaw and mouth behaviour.
6. PBR/toon-ready materials; no missing textures, broken transparency, inverted normals or pink fallback materials.
7. Outfit and accessory IDs recorded independently so an update cannot silently alter the canonical look.
8. Model is tested in every recurring location and in wide/medium/close-up cameras.
9. License permission explicitly covers game use, modification if modified, redistribution in the downloadable ZIP, commercial use if that is a future possibility, and public performance/characterization as required by the VRM metadata.
10. Human review compares screenshots side by side with the approved concept sheet.

**Initial performance budget (to be validated, not assumed):** target 25k–55k visible triangles per lead, with controlled LOD for crowds; 1K–2K texture maps per hero depending on actual GPU memory; no more than four principal humanoids in a close-up shot unless measured performance supports it. These are engineering budgets, not permission to simplify the hero model into primitive shapes.

## Scene style keys

- **Signal anomaly:** narrow cyan edge lights, subtle timecode drift, deliberate focus shift; glitch only during authored events, never as constant screen noise.
- **Campus / everyday:** daylight, clean colour, relaxed depth, warm faces, lively background detail.
- **Investigation / lab:** cooler key light, accurate workstation/network props, restrained data overlays and readable screens.
- **Private / emotional:** close lens, warm practical light, still camera, quiet ambience and visible micro-expression.
- **Night / reveal:** deep indigo environment, controlled neon highlights, silhouettes and a strong face key; avoid oversaturated cyberpunk clutter.
- **Ending / resolution:** warm gold and teal identity colours, calm camera, confident posture and a clean UI.

## Asset and identity lock procedure

- A candidate is only a candidate until the model file, metadata and license have been examined.
- VRM is a container format, not a license. Use the embedded VRM permissions together with the creator's authoritative terms.
- VRoid Studio's own rules distinguish user-created work from included pixiv presets; its included content is not automatically CC0. See the official creator guidelines and sample-model conditions.
- Use independently created Blender assets when the desired license is CC BY-SA or CC0; keep Blender's application license separate from the license of the artwork it creates.
- Preserve unmodified source copies and license files. Store adapted model source, export settings and source-to-export correspondence.
- Reject any model with unknown redistribution, modification or commercial permissions. Never remove embedded metadata or required attribution.

## Current status

All five principal model IDs are **pending**. The old browser runtime's procedural models do not meet this bible. No high-detail VRM/GLB model is approved until its exact model asset, permissions, file hash, rig/expression tests and visual review are attached to the lock record.
