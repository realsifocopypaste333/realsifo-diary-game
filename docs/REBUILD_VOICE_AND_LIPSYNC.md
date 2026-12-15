# Rebuild Voice and Lip-Sync System

## Non-negotiable player experience

Every spoken line in the English game must have a local audio file and an immutable speaker mapping. Required story speech must not depend on speechSynthesis, an online TTS endpoint, a remote API or a model download at play time. The ZIP must work after extraction with the network disabled.

## Proposed offline voice pipeline

1. Keep dialogue lines in structured English JSON with stable line_id, speaker_id, text, emotion, delivery, optional pause markers and a declared silent field.
2. Benchmark Kokoro-82M and the existing Piper English models. Evaluate clarity, pronunciation, emotional suitability, speed on CPU and per-character distinctness using the same audition script.
3. Create a voice profile for each principal only after listening review. Do not assume that an available speaker ID maps to a gender, accent or suitable acting style without auditioning it.
4. Generate every line as a separate audio asset. Normalize loudness and silence, preserve natural pauses, and export OGG/Vorbis or another Firefox-supported local format.
5. Generate a timestamp manifest for each line. Use phoneme/viseme alignment for mouth shape and jaw movement; keep the expression and body-action tags separate from raw audio timing.
6. Package voice clips, model and dataset notices, attribution records and SHA-256 hashes. The inference engine and large model weights may remain build-time only if the distributable ZIP contains all generated audio required by the game.
7. The game loads one exact clip from its local manifest, sets the actor by speaker_id, animates that actor only, and stops the previous clip on line change, skip, back, pause or chapter transition.
8. Replaying a line must replay the same clip and animation timing exactly. No line may accidentally use the prior speaker's voice.

## Candidate model review

A further candidate is the self-contained [LiteRT Community Kokoro-82M bundle](https://huggingface.co/litert-community/Kokoro-82M). Its current model card declares Apache-2.0 and describes one 295 MB LiteRT-LM file containing the acoustic model, 54 voice presets and its own text front ends for nine language/dialect groups, including American and British English. The model card estimates about 0.7–0.95 GB peak memory on CPU. It may be more convenient for build-time speech rendering than a Python stack with separately licensed phonemizer components. This is not yet tested in our pipeline; the exact model file, hash, inference library and voice IDs still require pinning and audition. The final ZIP should ship prerecorded voice clips rather than require the model at runtime.



| Candidate | Current license evidence | Intended role | Status |
|---|---|---|---|
| Kokoro-82M (upstream hexgrad/Kokoro-82M) | Upstream Hugging Face model card declares Apache-2.0 for the weights/voice packs. The exact inference wrapper and any included phonemizer dependencies still require separate audit. | Primary high-quality multi-voice audition candidate. | Not downloaded, auditioned or locked in this rebuild yet. |
| Existing Piper en_US-libritts_r-medium | Existing project voice manifest records the upstream Piper voice pack and dataset/model-card terms. Do not treat the repository MIT notice as replacing the individual model's dataset terms. | Offline fallback / CPU comparison. Speaker IDs must be individually auditioned. | Separate release exists; not integrated or approved for final voice cast yet. |
| Existing Piper en_GB-vctk-medium | Same individual model-card and dataset-attribution rule. | British-English comparison and candidate voice source. | Separate release exists; not integrated or approved for final voice cast yet. |
| Coqui XTTS-v2 | The model's CPML 1.0 says its model and outputs are for non-commercial use only. | Excluded from commercial-capable redistribution. | Do not use without a separate license granting the required rights. |

## Canonical voice map

The voice map must hold, per character:
- voice_profile_id, provider, exact repository/model revision and file hash.
- Speaker ID and voice preset (if any).
- Model card, dataset source, license URL and attribution.
- Language/accent, pronunciation dictionary, pitch/rate/energy settings and approved emotional range.
- Audition sample filenames and approval record.
- Generated audio manifest path and output SHA-256.

Voice map state stays pending until a blind audition is reviewed. Do not place a model name or speaker ID into the final cast by guesswork.

## Audio and performance schema

Each voiced line must reference:
- Stable story line_id.
- speaker_id.
- Exact relative audio path.
- Duration in milliseconds and SHA-256.
- Emotion and delivery performance tags.
- Timed phoneme/viseme events (e.g. aa, ih, ou, ee, oh) or a tested fallback envelope.
- Optional facial expression blend transitions.

For VRM models, drive the supported VRM expression controls after verifying the exact model's face map. Do not assume every VRM model exposes identical blendshape names or weights. Keep per-character calibration.

## Playback acceptance tests

- All script lines resolve to one audio file or an explicit silent marker.
- Audio metadata duration and actual decoded duration agree within tolerance.
- No file is zero bytes or all-silence unless explicitly declared.
- Each line's audio voice matches the character ID in the dialogue source.
- Changing lines stops old audio; no overlapping speech remains.
- Pause/resume, skip, auto-advance, history/replay and save/load preserve expected voice behaviour.
- Lip-sync begins and ends on the line's actual audio timestamps, not a fixed arbitrary timer.
- Firefox file:// playback succeeds with networking disabled.
- A complete run reaches every branch and ending without any missing clip.

## License notes

Apache-2.0 on a TTS model does not automatically relicense other inference software, phonemizers or any bundled runtime dependency. Keep an exact software bill of materials for the offline build. Piper's model cards and datasets must be retained individually. Generated voice output should only be distributed after checking the upstream model and applicable output terms. Do not use real-person voice cloning without explicit permission.


## Newly sourced 3D voice/character asset candidates

- Four humanoid VRM/GLB candidate source: [Cyber-Fantasy 3D Avatar Pack #1](https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1). Its creator page states CC0 1.0, four distinct rigged avatars, 15 expressions and SpringBones. The models have not been downloaded, imported, assigned to the story cast or approved. The accessory theme needs a deliberate character redesign.
- Separate penguin candidate: [Vinish.Dev penguin models](https://vinish.dev/free-3d-models/penguins), CC BY 4.0. The King Penguin is advertised with six animation clips and roughly 27.7k triangles. Required creator credit and any modifications must be included. Not yet acquired or validated.
- Full source/permission/tri-count notes are in `docs/REBUILD_ASSET_SOURCE_AUDIT.md`; machine-readable candidate records are in `rebuild/manifests/asset-candidates.json`.
