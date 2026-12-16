#!/usr/bin/env python3
"""Render Preview 02 voice and SFX from already-published repo assets.

Piper and its ONNX weights are build-time inputs only. The game ZIP contains
pre-rendered OGG clips, amplitude envelopes, CC0 SFX and notices; no TTS engine,
ONNX weights, internet API, CDN or runtime model download is required.
"""
from __future__ import annotations
import argparse, array, hashlib, json, math, shutil, subprocess, tempfile, wave, zipfile
from pathlib import Path, PurePosixPath

VOICE_ARCHIVE_SHA256 = "ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd"
SFX_ARCHIVE_SHA256 = "43658033e135f51cc4baae08b6bee0ece11359f0b2b3506eea79ca6191c201f6"
VOICE_MODEL_NAME = "en_US-libritts_r-medium.onnx"
EXPECTED_SFX_COUNT = 151
SPEAKER_IDS = {"shila": 0, "narrator": 1}
FRAME_MS = 50

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def verify_archive(path: Path, expected_hash: str, label: str) -> None:
    if not path.is_file():
        raise RuntimeError(f"{label} archive is missing: {path}")
    actual = sha256(path)
    if actual != expected_hash:
        raise RuntimeError(f"{label} archive SHA-256 mismatch: {actual}")

def safe_extract(archive_path: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    root = destination.resolve()
    with zipfile.ZipFile(archive_path) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError(f"Corrupt archive member: {bad}")
        for info in archive.infolist():
            name = info.filename.replace("\\", "/")
            relative = PurePosixPath(name)
            if relative.is_absolute() or ".." in relative.parts:
                raise RuntimeError(f"Unsafe ZIP path rejected: {name}")
            mode = (info.external_attr >> 16) & 0xFFFF
            if mode and (mode & 0o170000) == 0o120000:
                raise RuntimeError(f"Symbolic link rejected: {name}")
            target = (destination / Path(*relative.parts)).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"ZIP path escapes extraction root: {name}")
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info) as source, target.open("wb") as output:
                shutil.copyfileobj(source, output)

def copy_notice_files(source_root: Path, output_root: Path, names: set[str]) -> list[str]:
    copied = []
    for source in source_root.rglob("*"):
        if source.is_file() and source.name in names:
            relative = source.relative_to(source_root)
            target = output_root / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
            copied.append(relative.as_posix())
    return copied

def load_scene(scene_path: Path) -> dict:
    raw = scene_path.read_text(encoding="utf-8")
    prefix = "window.IDOL_SCENE_PREVIEW = "
    if not raw.startswith(prefix):
        raise RuntimeError(f"Unexpected scene data format: {scene_path}")
    payload = json.loads(raw[len(prefix):].strip().rstrip(";"))
    lines = payload.get("lines")
    if not isinstance(lines, list) or len(lines) != 9:
        raise RuntimeError("Preview 02 must contain exactly nine canonical dialogue lines.")
    ids = [item.get("line_id") for item in lines]
    if len(set(ids)) != len(ids) or any(not item for item in ids):
        raise RuntimeError("Every Preview 02 line must have a unique stable line_id.")
    return payload

def speech_envelope(wav_path: Path) -> tuple[int, list[float]]:
    with wave.open(str(wav_path), "rb") as audio:
        channels, width, rate, frames = audio.getnchannels(), audio.getsampwidth(), audio.getframerate(), audio.getnframes()
        if width != 2 or channels not in (1, 2) or rate < 16000 or frames < rate // 5:
            raise RuntimeError(f"Unexpected or too-short Piper WAV: {wav_path}")
        raw = audio.readframes(frames)
    samples = array.array("h")
    samples.frombytes(raw)
    if channels == 2:
        samples = array.array("h", [round((samples[i] + samples[i + 1]) / 2) for i in range(0, len(samples), 2)])
    window = max(1, round(rate * FRAME_MS / 1000))
    envelope = []
    for start in range(0, len(samples), window):
        chunk = samples[start:start + window]
        if not chunk:
            continue
        rms = math.sqrt(sum(sample * sample for sample in chunk) / len(chunk)) / 32768
        envelope.append(round(max(0.0, min(1.0, (rms - 0.012) * 3.1)), 3))
    duration_ms = round(frames * 1000 / rate)
    if duration_ms < 200 or not envelope or max(envelope) < 0.02:
        raise RuntimeError(f"Piper output is empty or nearly silent: {wav_path}")
    return duration_ms, envelope

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--voices-zip", type=Path, required=True)
    parser.add_argument("--sfx-zip", type=Path, required=True)
    parser.add_argument("--scene", type=Path, default=Path("game/scene-01-data.js"))
    parser.add_argument("--output", type=Path, default=Path("game/assets/audio"))
    args = parser.parse_args()

    verify_archive(args.voices_zip, VOICE_ARCHIVE_SHA256, "Piper English voices")
    verify_archive(args.sfx_zip, SFX_ARCHIVE_SHA256, "Kenney CC0 SFX")
    scene = load_scene(args.scene)

    with tempfile.TemporaryDirectory(prefix="idol-penguin-preview-audio-") as temporary:
        temporary_root = Path(temporary)
        voices_root, sfx_root = temporary_root / "voices", temporary_root / "sfx"
        safe_extract(args.voices_zip, voices_root)
        safe_extract(args.sfx_zip, sfx_root)

        model_candidates = list(voices_root.rglob(VOICE_MODEL_NAME))
        if len(model_candidates) != 1:
            raise RuntimeError(f"Expected one {VOICE_MODEL_NAME}, found {len(model_candidates)}")
        model_path = model_candidates[0]
        config_path = Path(str(model_path) + ".json")
        if not config_path.is_file():
            raise RuntimeError(f"Matching Piper JSON configuration is missing: {config_path}")
        model_config = json.loads(config_path.read_text(encoding="utf-8"))
        speaker_count = int(model_config.get("num_speakers") or len(model_config.get("speaker_id_map") or {}))
        if speaker_count < max(SPEAKER_IDS.values()) + 1:
            raise RuntimeError(f"LibriTTS-R model exposes only {speaker_count} speakers.")

        library_roots = [p for p in sfx_root.rglob("library") if p.is_dir()]
        if len(library_roots) != 1:
            raise RuntimeError(f"Expected one CC0 SFX library directory, found {len(library_roots)}")
        library = library_roots[0]
        ogg_files = sorted(p for p in library.rglob("*.ogg") if p.is_file())
        if len(ogg_files) != EXPECTED_SFX_COUNT:
            raise RuntimeError(f"Expected {EXPECTED_SFX_COUNT} CC0 OGG sound effects, found {len(ogg_files)}")

        output_root = args.output
        if output_root.exists():
            shutil.rmtree(output_root)
        voice_output, sfx_output = output_root / "voice", output_root / "sfx"
        notice_output = output_root / "source-notices"
        voice_output.mkdir(parents=True)
        sfx_output.mkdir(parents=True)
        notice_output.mkdir(parents=True)

        audio_names, sfx_records = [], []
        for source in ogg_files:
            relative = source.relative_to(library)
            data = source.read_bytes()
            if not data.startswith(b"OggS") or len(data) < 128:
                raise RuntimeError(f"Invalid CC0 OGG file: {source}")
            target = sfx_output / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, target)
            audio_names.append(relative.as_posix())
            sfx_records.append({"path": "assets/audio/sfx/" + relative.as_posix(),
                                "size_bytes": target.stat().st_size, "sha256": sha256(target)})

        copied_sfx_notices = copy_notice_files(
            library, notice_output / "cc0-sfx",
            {"ASSET_MANIFEST.json", "LICENSE_AND_CREDITS.md", "UPSTREAM_README.md", "UPSTREAM_LICENSE.txt"},
        )
        if not any(name.endswith("ASSET_MANIFEST.json") for name in copied_sfx_notices):
            raise RuntimeError("Original Kenney CC0 per-file asset manifest is missing.")
        if not any(name.endswith("UPSTREAM_LICENSE.txt") for name in copied_sfx_notices):
            raise RuntimeError("Original Kenney upstream CC0 license notices are missing.")

        voice_notice_files = copy_notice_files(
            voices_root, notice_output / "piper-libritts-r",
            {"MODEL_CARD", "MODEL_CARD.md", "README.md", "LICENSE", config_path.name},
        )
        if not any(Path(name).name in {"MODEL_CARD", "MODEL_CARD.md"} for name in voice_notice_files):
            raise RuntimeError("The Piper LibriTTS-R model card is missing from the published voice pack.")

        try:
            from piper_tts import PiperVoice, SynthesisConfig
        except ImportError as exc:
            raise RuntimeError("Build-time dependency piper-tts==1.9.0 is required.") from exc
        voice = PiperVoice.load(str(model_path))

        voice_records = {}
        for line in scene["lines"]:
            line_id, speaker = line["line_id"], line["speaker"]
            if speaker not in SPEAKER_IDS:
                raise RuntimeError(f"Unmapped Preview 02 speaker: {speaker}")
            speaker_id = SPEAKER_IDS[speaker]
            wav_path, ogg_path = temporary_root / (line_id + ".wav"), voice_output / (line_id + ".ogg")
            with wave.open(str(wav_path), "wb") as target:
                voice.synthesize_wav(line["text"], target, syn_config=SynthesisConfig(speaker_id=speaker_id))
            duration_ms, envelope = speech_envelope(wav_path)
            subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-i", str(wav_path),
                            "-map_metadata", "-1", "-c:a", "libvorbis", "-q:a", "5", str(ogg_path)], check=True)
            if not ogg_path.is_file() or not ogg_path.read_bytes().startswith(b"OggS"):
                raise RuntimeError(f"Failed to encode local OGG voice line: {line_id}")
            voice_records[line_id] = {
                "file": f"assets/audio/voice/{line_id}.ogg", "speaker": speaker, "speaker_id": speaker_id,
                "voice_model": "Piper en_US-libritts_r-medium", "duration_ms": duration_ms,
                "frame_ms": FRAME_MS, "mouth": envelope, "sha256": sha256(ogg_path),
                "size_bytes": ogg_path.stat().st_size,
            }
            wav_path.unlink(missing_ok=True)

        if len(voice_records) != len(scene["lines"]):
            raise RuntimeError("Not all canonical scene lines received a rendered local voice clip.")
        (output_root / "asset-index.js").write_text(
            "window.IDOL_ASSET_INDEX = " + json.dumps({"audioFiles": audio_names}, separators=(",", ":")) + ";\n",
            encoding="utf-8",
        )
        voice_index = {
            "schema_version": 1, "source_archive_sha256": VOICE_ARCHIVE_SHA256,
            "model_file_sha256": sha256(model_path), "model": "rhasspy/piper-voices en_US-libritts_r-medium",
            "runtime_inference_required": False,
            "cast_approval": "pending — temporary preview voices, not final character casting",
            "lines": voice_records,
        }
        (output_root / "voice-index.js").write_text(
            "window.IDOL_VOICE_INDEX = " + json.dumps(voice_index, ensure_ascii=False, separators=(",", ":")) + ";\n",
            encoding="utf-8",
        )
        voice_notice = f"""# Preview 02 voice and audio provenance

This preview uses locally pre-rendered English line audio. Piper TTS and its ONNX model are build-time tools only; neither the game runtime nor the final ZIP needs Piper, Python, a model download, an API, a server or an internet connection.

- Existing published model archive: realsifo-diary-english-piper-voices-v1.zip
- Archive SHA-256: {VOICE_ARCHIVE_SHA256}
- Exact rendered model: en_US-libritts_r-medium.onnx
- Model file SHA-256: {sha256(model_path)}
- Dataset/model-card attribution: LibriTTS-R; see the preserved source model card in source-notices/piper-libritts-r/.
- Temporary technical speaker mapping: Shila speaker ID 0; Narrator speaker ID 1. This is preview-only, not a reviewed or approved voice cast. rebuild/manifests/voice-cast.json intentionally remains pending.
- Every one of the nine canonical scene lines has a separate OGG file, stable line ID, duration, SHA-256 and a measured 50 ms audio-amplitude envelope for the character's mouth animation.
- The local game uses no browser speech synthesis and no online voice service.

The model pack and dataset have separate conditions. Retain the original model card and attribution materials; do not treat the model repository's software license as replacing dataset terms.
"""
        (notice_output / "VOICE-SOURCE-NOTICES.md").write_text(voice_notice, encoding="utf-8")
        manifest = {
            "package": "IDOL PINGUIN Preview 02 offline audio assets",
            "requires_network_at_runtime": False, "piper_runtime_or_onnx_shipped": False,
            "piper_source_archive_sha256": VOICE_ARCHIVE_SHA256, "sfx_source_archive_sha256": SFX_ARCHIVE_SHA256,
            "voice_line_count": len(voice_records), "cc0_sfx_count": len(sfx_records),
            "voice_lines": voice_records, "sfx_files": sfx_records,
        }
        (output_root / "AUDIO-ASSET-MANIFEST.json").write_text(
            json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )

    print(json.dumps({"output": str(args.output), "voice_lines": 9, "cc0_sfx_files": EXPECTED_SFX_COUNT,
                      "onnx_weights_shipped": False, "runtime_inference_required": False,
                      "voice_archive_sha256": VOICE_ARCHIVE_SHA256, "sfx_archive_sha256": SFX_ARCHIVE_SHA256}, indent=2))

if __name__ == "__main__":
    main()
