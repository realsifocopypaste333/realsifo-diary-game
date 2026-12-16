# IDOL PINGUIN — Main Game Preview 02 (Offline Audio Build)

This is a **single-scene, playable build of the main game runtime**: Scene 01 — The Impossible Upload. It is not the complete 24-chapter campaign.

## Run offline
1. Download and extract the ZIP.
2. Disconnect the computer from the internet (or block Firefox network access).
3. Open the extracted index.html directly in Firefox.
4. Choose **PREVIEW 02 · PLAY SCENE 01**.
5. The nine English dialogue lines play from local OGG files. Use the voice toggle and volume slider in Game Settings.
6. Compare the two displayed timestamps and choose **RECORD BOTH TIMES** to continue.
7. Use **RETURN TO MENU** or **REPLAY SCENE**.

No web server, CDN, account, online API, browser speech synthesis or runtime TTS model download is used. The archive includes:
- The local Three.js renderer and the actual main-game runtime.
- Nine pre-rendered Piper LibriTTS-R English OGG clips, keyed by stable story line IDs.
- Audio amplitude envelopes sampled from each voice clip. Shila's procedural mouth animation follows that clip's envelope while it plays; this is amplitude-driven preview lip motion, not phoneme-perfect viseme lip-sync.
- 151 Kenney CC0 OGG UI/interface sound effects and their original license/manifest notices.
- Local procedural background music generated with Web Audio, requiring no music file or network access.
- A complete SHA-256 asset manifest and audio provenance.

Piper and the 144 MB ONNX voice-model archive are used **only while building** the package. The ONNX model, Python TTS runtime and any online services are not shipped or needed to play the game. The voice assignment Shila=LibriTTS-R speaker 0 and Narrator=speaker 1 is temporary technical preview mapping; final voice-cast approval remains pending.

The scene still uses the project's provisional procedural Shila character and a stylized home-studio blockout. Final approved VRM casting, consistent production wardrobe, finished cinematic environment, phoneme-level lip-sync and a recorded full soundtrack are not represented as complete here.

## Licenses and attribution
- Three.js: MIT; see assets/vendor/THREE-LICENSE.txt.
- Kenney interface SFX: CC0 1.0; original pack license, source readme and per-file hash inventory are under assets/audio/source-notices/cc0-sfx/.
- Voice audio: generated from the existing Piper LibriTTS-R voice pack. Its source model card, configuration and archive provenance are preserved under assets/audio/source-notices/piper-libritts-r/. The model card's dataset conditions and attribution still apply.
- Original game code and story licenses are included in the package.
- NCS audio is not included; no NCS license is implied.

The audio builder verifies the exact SHA-256 hashes of the two previously published repository release archives before extracting them. It rejects a missing model card, invalid OGG files, incomplete line mappings and incomplete SFX source manifests.
