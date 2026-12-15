# IDOL PINGUIN — Character and 3D Visual Bible

## Visual target

A polished, warm, expressive **3D anime visual novel** with a school-life atmosphere and cinematic storytelling. The visual target is not a collection of unrelated avatar models. It is a single art direction shared by every location and every returning character.

### Rendering and framing

- Primary composition: 16:9 cinematic framing, with dialogue-safe space in the lower third.
- Camera language: establish the location, frame the active speaker, then use restrained reaction close-ups. Do not cut randomly during a sentence.
- Character rendering: clean anime silhouettes, soft cel shading, controlled outline width, readable facial features, gentle rim light, and restrained bloom.
- Lighting: morning campus light; neutral classroom/lab lighting; warm studio key light; auditorium spotlights; sunset rooftop palette.
- Backgrounds: combine modular 3D geometry and props with HDRI/light probes. A panorama alone is not a walkable stage.
- UI: one English typography system, consistent speaker labels, accessible contrast, predictable dialogue spacing, and matching menu/icon behavior.

## Canonical cast policy

The source story names the characters and their roles, but it does not define exact hair colors, facial geometry, body proportions, clothing designs, or VRM file identities. These details must be established in an approved concept sheet before a production model is locked. The following are design constraints, not claims about details in the source script.

| Character | Narrative identity | Design anchor to approve | Performance profile |
|---|---|---|---|
| Shila | Popular creator who experiences a privacy incident and becomes an advocate for digital freedom | Lead silhouette; school uniform; a recognizable creator accessory; a clear visual change from anxious to confident | Expressive, empathetic, curious; close-up reaction shots |
| Realsifo | Computer-savvy and supportive classmate | Distinct silhouette; practical tech accessory; a stable school outfit | Calm, explanatory gestures; points to diagrams/screens |
| Silvia | Careful friend who understands digital security | Distinct silhouette; tidy visual language; a stable notebook/device prop | Observant expressions; measured, precise gestures |
| Handoko | Humorous classmate who likes trying new software | Distinct silhouette; recognizable playful accessory; stable outfit accents | Comedic timing, expressive reactions, readable hand gestures |
| Idol Penguin | Penguin mascot representing the friends' digital-freedom campaign | A purpose-built penguin character with one approved color/material design | Short mascot poses, waves, mascot-screen animations |

## Model lock

The current public VRM library contains 300 **generic base models**. It is a selection pool, not a final character cast.

For each approved lead model, create one immutable record containing:
- Character ID and canonical display name.
- Source pack, upstream model name, source URL, original filename, license, and attribution.
- SHA-256 of the exact source model.
- Approved edited-model hash and modification notes.
- Skeleton/armature mapping, rest pose, humanoid scale, root orientation, and facial blend-shape map.
- Hair, outfit, material, eye, skin, and accessory identifiers.
- Approved animation set and expression mapping.
- Voice model ID and voice configuration ID.
- Approval date and reviewer.

Do not replace the character model silently. A new base model is a character redesign and requires a deliberate review plus screenshot comparisons across every recurring scene.

### Background characters

Unused VRM models may be evaluated for secondary students or distant crowd members. To preserve the style:
- Use only a curated subset with compatible topology, proportions, and facial style.
- Apply the same toon shader, outline policy, lighting, scale range, and texture budget.
- Avoid mixing realistic avatars, chibi models, and anime leads in a single close-up.
- Background crowd models may be simplified, but they must still pass the visual style gate.
- Keep the penguin mascot separate from the humanoid VRM pool.

## Scene palette and staging

| Story location | Mood | Camera / lighting | Required asset categories |
|---|---|---|---|
| School gate and courtyard | Welcoming, energetic | Wide morning establishing shot; soft sunlight | School exterior, trees, walkway, signage, students |
| Classroom | Familiar, social | Eye-level two-shots; neutral soft fill | Desks, chairs, board, windows, school supplies |
| Courtyard rest area | Friendly and private | Medium group shots; leafy bounce light | Benches, trees, tables, campus props |
| Computer lab | Focused and technical | Monitor glow balanced with soft fill | Workstations, chairs, monitors, router prop, whiteboard |
| Shila's home | Personal, safe, reflective | Warm practical lights; intimate framing | Desk, laptop, phone prop, shelves, home interior |
| Creative workshop | Curious, playful | Gentle camera moves and screen inserts | Drawing tablet, camera, editing workstation, microphone |
| Recording studio | Determined, creative | Key/fill/rim studio lighting | Camera, softbox, mic, acoustic treatment |
| Auditorium | Emotional, uplifting | Stage-wide shot, spotlights, audience silhouettes | Stage, display wall, microphones, seats, banners |
| FOSS community booth | Welcoming, collaborative | Eye-level walk-through, bright even light | Booth tables, posters, demo laptops, stickers |
| Rooftop at sunset | Quiet, hopeful | Slow wide shot and warm close-ups | Roof parapet, bench, city silhouette, sunset HDRI |

## Animation and expression rules

Use a shared expression vocabulary, with per-character tuned blend-shape values:
- Neutral, happy, concerned, worried, relieved, surprised, focused, laughing.
- Idle breathing and blinking should be subtle.
- Lip sync must follow the English voice line timing.
- Gesture intensity should match the character's personality and the emotional state of the scene.
- Blend transitions instead of popping between animation clips.
- Do not make every character idle, blink, gesture, or smile in identical timing; consistency means stable identity, not robotic synchronization.

## Asset selection rules

- Use the Kenney and Poly Haven packs as building blocks for stage dressing, not as an already complete anime school.
- Use the selected 3D assets only after scale, material, collision, and camera tests.
- Keep source textures and license files with derivative assets.
- A model in the downloadable VRM bank is not automatically game-ready.
- A screenshot used as a visual reference is not automatically a 3D game asset.
- A character-specific custom model must have a clear source/license record and an approved model-lock entry.

## Review checklist

- [ ] The same Shila model, hair, uniform, rig, and voice are used in every chapter.
- [ ] The same Realsifo model identity and outfit continuity are maintained.
- [ ] The same Silvia model identity and outfit continuity are maintained.
- [ ] The same Handoko model identity and outfit continuity are maintained.
- [ ] The penguin mascot is a distinct penguin.
- [ ] All close-up facial expressions work without mesh distortion.
- [ ] Lighting and exposure match between shots in the same location.
- [ ] Every stage has a scene manifest and camera plan.
- [ ] UI and all dialogue are English.
- [ ] Every model and material has a traceable license record.
