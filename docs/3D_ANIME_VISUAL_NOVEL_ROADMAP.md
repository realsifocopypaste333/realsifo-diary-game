# IDOL PINGUIN — 10-Stage 3D Anime Visual Novel Production Plan

## Product direction

**IDOL PINGUIN** is planned as a fully English, story-first **3D anime visual novel**. The player follows Shila and her friends through a cinematic school-life story about privacy, friendship, GNU/Linux, Free Software, responsible security habits, creativity, and community. The intended presentation combines expressive 3D anime characters and explorable 3D scenes with a polished visual-novel dialogue layer, cinematic camera direction, music, sound design, and optional learning interactions.

This is a production plan and acceptance specification, not a claim that the playable game already exists. The repository currently contains the story and source asset banks; the game runtime still has to be built and tested.

## The ten stages

### 1. Lock the story, English localization, and player experience

**Work**
- Use `story/MAIN_STORY_IDOL_PINGUIN_EN.md` as the primary in-game script. Keep the supplied Indonesian script as the preserved source, not as the game's default language.
- Keep the original 24-page sequence, four named friends, main privacy incident, learning journey, and ending.
- Create an editorial pass for natural English dialogue, consistent terminology, subtitle length, reading speed, and age-appropriate treatment of online harassment.
- Define choice points that let players explore a topic, ask a follow-up question, or choose a safe learning path without changing the central message.
- Add chapter summaries, character introductions, content notes, and an optional glossary for technical terms.

**Acceptance gate**
- Every menu, tutorial, subtitle, notification, caption, achievement, credits page, accessibility label, and voice line is English.
- The 24 pages remain consecutive and no scene or character is silently removed.
- A native-level editorial review and in-game text-overflow tests pass.

### 2. Establish the anime art bible and canonical character models

**Work**
- Approve one canonical design sheet for Shila, Realsifo, Silvia, Handoko, and the separate Idol Penguin mascot.
- The current 300-model CC0 VRM bank is a candidate library, not 300 interchangeable protagonists. Review candidates, select one base model per lead, and record the exact model file hash, source, license, rig, scale, and approved edits in a character-lock manifest.
- Keep a single canonical model, skeleton mapping, hair/accessory design, school uniform, material palette, and proportion for each recurring character.
- Use other selected models only for background students/NPCs after a consistent toon-material and scale treatment. Do not randomly swap models between scenes.
- Build the penguin mascot as a distinct penguin model. A generic humanoid VRM is not an acceptable substitute.
- Define a restrained anime look: clean silhouettes, controlled outlines, soft cel shading, expressive but readable faces, consistent lighting, and restrained bloom.

**Acceptance gate**
- Each principal has one approved model identity and one versioned character sheet.
- A scene-to-scene comparison shows no unapproved face, hair, body, outfit, scale, or rig changes.
- All models pass import, material, armature, facial-expression, and animation checks.

### 3. Curate and expand the licensed asset library

**Already in the repository**
- 300 generic CC0 VRM base avatars in the R1/R2/R3 release banks.
- 1,133 indexed Kenney modular environment assets, including 168 GLB models.
- 56 Poly Haven 360-degree HDR panoramas.
- Two English Piper model families with their model cards and dataset notices.

**Additions being prepared**
- Seven Kenney CC0 audio packs: UI Audio, Interface Sounds, Impact Sounds, Sci-fi Sounds, Digital Audio, Music Jingles, and RPG Audio. Their source pages list 545 assets in total. The audio release is not considered published until the acquisition workflow completes and its manifest, file checks, and release asset are verified.
- Two real GNU/Linux visual-reference screenshots from Wikimedia Commons, with separate license notices and attribution. They are archival reference images, not fabricated current desktop captures.
- Additional character, campus, classroom, studio, nature, furniture, and community-event assets only where the scene audit identifies a real gap.
- Additional music with sustained ambient/emotional loops from CC0 or CC BY sources only after each individual track's author, source URL, license, and file hash have been verified.

**Acceptance gate**
- Every included item has a per-file or per-pack provenance record, source URL, exact license, creator/attribution where required, modification note, and SHA-256.
- No unknown, scraped, unlicensed, NC, or ND item enters a redistributable game package.
- Duplicate files and near-duplicates are detected before package creation.

### 4. Build the 3D story locations

Create coherent reusable sets for:
1. Komputek School entrance and courtyard.
2. Classroom and school corridors.
3. Outdoor rest area / shaded courtyard.
4. Computer laboratory and network demonstration area.
5. Shila's home and study desk.
6. Creative workshop with tablets and workstations.
7. School recording studio and camera setup.
8. Auditorium and public campaign stage.
9. FOSS community booth / exhibition floor.
10. Rooftop at sunset.

Each set needs a consistent world scale, modular collision, lighting profile, scene dressing, ambient audio, navigation/camera marks, and a low-detail fallback for limited hardware. HDR panoramas are lighting/background aids, not complete 3D levels. Kenney environment packs are modular props, not ready-made story locations.

**Acceptance gate**
- All 24 story pages map to a concrete scene, camera setup, cast, lighting cue, and asset manifest.
- No missing prop, collision hole, floating character, broken transition, or mismatched scene scale remains in the reviewed chapter set.

### 5. Implement the visual-novel runtime

Use Babylon.js as the sole browser runtime engine. Godot is an optional authoring tool for scene blockouts and layout experiments; Blender is used for character, rig, and animation production. Do not ship a Godot runtime alongside Babylon.js. Pin editor/tool versions only after a non-destructive interchange prototype passes. See `docs/HYBRID_GODOT_BABYLON_VN_PIPELINE.md`.

Implement:
- A chapter/scene state machine.
- Dialogue data stored separately from scene logic.
- Speaker names, typewriter/reveal speed, skip, auto-advance, backlog, pause, and save/load.
- Branch choices, flags, relationship/context variables, and deterministic chapter checkpoints.
- A cinematic 3D stage with camera rails, controlled cuts, close-ups, reaction shots, depth of field used sparingly, and transitions.
- English-first UI, keyboard/gamepad navigation, scalable text, subtitle controls, and reduced-motion settings.
- An asset registry so each scene requests exact approved model IDs and exact audio IDs.

**Acceptance gate**
- A complete vertical slice (school scene → privacy alert → friends' discussion) is playable from start to save/load with no missing resources.
- Dialogue can be tested without hard-coding text into scene scripts.
- Save/load restores chapter, dialogue position, choices, and player settings correctly.

### 6. Add character performance and cinematic direction

**Work**
- Create approved idle, listening, talking, pointing, walking, sitting, cheering, and reaction animations.
- Use a fixed expression set: neutral, happy, concerned, worried, relieved, surprised, focused, and laughing.
- Map facial blend shapes consistently; verify blinking, eye gaze, mouth shapes, and lip-sync timing.
- Use shot types deliberately: wide establishing shots, medium two-shots, over-the-shoulder explanations, close-up reaction shots, and stage-wide finale shots.
- Keep the lead characters on the same approved base models in every scene.
- Use transition poses and animation blending to avoid snapping between idle, talk, and reaction states.

**Acceptance gate**
- Every recurring character has a reviewed animation/expression sheet.
- No character changes identity across the chapter.
- Dialogue lip-sync and expression triggers are synchronized to the English line timing.

### 7. Compose the music, voice, and soundscape

**Work**
- Build an audio cue sheet by emotional and story function: school-morning theme, friendship, privacy tension, investigation, discovery, creative montage, reflective rooftop, and uplifting Idol Penguin finale.
- Use Kenney CC0 assets for UI interactions, notification cues, footsteps/foley, digital/network sounds, and short stingers after validating the downloaded files.
- Use sustained music loops from individually verified CC0 or CC BY works. Jingles are stingers, not a substitute for a full emotional score.
- Give each lead one stable English voice identity. Pick a small number of Piper speakers only after listening tests; do not switch a character's voice between scenes.
- Use the published English Piper models as candidates only. Their voice weights, configuration, model cards, and dataset conditions must travel together. Voice playback and lip-sync are not yet integrated.
- Include a mute mixer, separate music/voice/SFX sliders, subtitle parity, ducking, loop checks, and audio-device fallback.

**Acceptance gate**
- Every audio file has a source/license record and hash.
- Music loops do not click at loop boundaries; dialogue is intelligible; voices remain consistent; UI sounds are not fatiguing.
- No NCS music is bundled unless a separate written game/media license has been obtained.

### 8. Make the GNU/Linux and Free Software learning scenes factual

**Work**
- Use real original-source screenshots from Wikimedia Commons with their actual license statements and attribution.
- Use actual GNU/Linux commands and official manuals. Clearly identify each command's source package: GNU Coreutils, Bash builtin, util-linux, procps, iproute2, systemd, or Debian APT. Do not label every Linux command as a GNU command.
- Add short interactive terminal exercises using read-only diagnostic commands first: `pwd`, `ls -lah`, `uname -srmo`, `cat /etc/os-release`, `df -h`, `free -h`, `lsblk -f`, `ip -brief address`, `systemctl --failed`, and `journalctl -b -p warning..alert`.
- Teach what commands do before asking players to type them. Distinguish inspection commands from package-management or administrator commands that modify the system.
- Never run a command on the player's host. The game terminal is a safe simulated exercise with known sample output, unless a separately reviewed local sandbox is implemented later.

**Acceptance gate**
- Every command is checked against its official or distribution man page.
- The game never invents a terminal flag, output, package name, or success message.
- Real screenshots and simulated terminal examples are clearly distinguished.

### 9. Test quality, visual consistency, performance, and accessibility

**Work**
- Run script checks, asset-manifest checks, scene-load tests, dialogue tests, save/load tests, audio playback tests, VRM import tests, and Linux packaging tests.
- Add screenshot comparison tests for the canonical character models and recurring locations.
- Test Debian GNU/Linux on the intended minimum hardware, as well as a stronger reference machine. Measure actual CPU, RAM, VRAM, load times, frame pacing, storage, and thermal behavior.
- Offer scalable rendering quality, reduced post-processing, texture budgets, LODs, compressed audio, and a low-memory texture/audio profile.
- Test keyboard, mouse, gamepad, subtitles, high-contrast UI, text scaling, color contrast, and reduced motion.
- Use a separate clean runner/container for tests; never change the user's installed Linux services or data.

**Acceptance gate**
- No critical scene-load, dialogue, save/load, licensing, or asset-import failure.
- No unsupported hardware claim: a test is marked passed only on the hardware and OS actually measured.
- The main chapter is stable across two full end-to-end regression cycles.

### 10. Package, audit licenses, and publish the game

**Work**
- Create a reproducible Linux build first, then optional Windows/Web exports only after compatibility is demonstrated.
- Bundle all required scenes, models, textures, fonts, music, SFX, voice models, engine notices, third-party notices, and offline help pages.
- Generate an SBOM and per-file `THIRD_PARTY_NOTICES.md` from the final package, not from a planned asset list.
- Verify offline operation with network access disabled.
- Publish source code, build instructions, checksums, release notes, known limitations, and a complete attribution/license bundle.
- Keep the story CC BY-SA 4.0, engine MIT, toolchain licenses, and each asset's own license separate. Do not force one license onto unrelated third-party materials.

**Acceptance gate**
- A clean Debian install can launch the packaged game offline.
- Every shipped asset maps to a verified license record.
- The release archive passes checksum, dependency, startup, scene, audio, and save/load checks.
- The release is called complete only after the full playable story, not just the documentation or asset library, passes the gates above.

## Global consistency rules

1. The English edition is the default game script and UI language.
2. The four friends each have one locked model identity, rig, outfit set, and voice identity.
3. Idol Penguin is a distinct penguin mascot.
4. Every scene uses a declared asset manifest; no random scene-time model substitutions.
5. All technical instructions are verified against official manuals and are safe to present to beginners.
6. License metadata is stored beside the asset and included in the final credits/notice bundle.
7. Downloading an asset is not the same as importing it, integrating it, or approving it for a character.
8. No placeholder, unverified workflow, or successful documentation test is described as a finished playable game.
