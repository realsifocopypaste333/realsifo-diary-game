#!/usr/bin/env python3
"""Assemble a real browser-side Piper runtime for the offline main-game preview.

The output contains ONNX voice models and WASM inference/phonemization engines.
It does not synthesize or store dialogue clips. Speech is generated from the
current dialogue text in the browser at runtime.
"""
from __future__ import annotations
import argparse
import hashlib
import json
import shutil
import tempfile
import zipfile
from pathlib import Path, PurePosixPath

VOICE_ARCHIVE_SHA256 = "ee038508a736617de7f0f231d3bc74c2a9a2f9b3b5e1eb63a68819d92300d4cd"

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def safe_extract(archive_path: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    root = destination.resolve()
    with zipfile.ZipFile(archive_path) as archive:
        corrupt = archive.testzip()
        if corrupt:
            raise RuntimeError(f"Corrupt voice archive member: {corrupt}")
        for info in archive.infolist():
            name = info.filename.replace(chr(92), "/")
            relative = PurePosixPath(name)
            if relative.is_absolute() or ".." in relative.parts:
                raise RuntimeError(f"Unsafe archive path rejected: {name}")
            mode = (info.external_attr >> 16) & 0xFFFF
            if mode and (mode & 0o170000) == 0o120000:
                raise RuntimeError(f"Symbolic link rejected: {name}")
            target = (destination / Path(*relative.parts)).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"Archive path escapes extraction root: {name}")
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info) as source, target.open("wb") as output:
                shutil.copyfileobj(source, output)

def copy_required(source: Path, destination: Path, label: str) -> None:
    if not source.is_file():
        raise RuntimeError(f"Required {label} is missing: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, destination)

def ensure_package_license(package_root: Path, target_root: Path, copyright_holder: str) -> Path:
    """Preserve upstream license files, or use a fail-closed MIT metadata fallback."""
    target_root.mkdir(parents=True, exist_ok=True)
    candidates = [
        path for pattern in ("LICENSE*", "COPYING*")
        for path in package_root.glob(pattern) if path.is_file()
    ]
    if candidates:
        for notice in candidates:
            copy_required(notice, target_root / notice.name, "upstream license notice")
        return target_root / candidates[0].name

    metadata_path = package_root / "package.json"
    if not metadata_path.is_file():
        raise RuntimeError(f"Upstream license text and package metadata are missing: {package_root}")
    metadata = json.loads(metadata_path.read_text(encoding="utf-8"))
    declared = metadata.get("license")
    license_type = declared.get("type") if isinstance(declared, dict) else declared
    if str(license_type).upper() != "MIT":
        raise RuntimeError(f"No license file found and package metadata does not declare MIT: {license_type!r}")

    notice = f"""MIT License

Copyright (c) {copyright_holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
"""
    destination = target_root / "LICENSE-MIT.txt"
    destination.write_text(notice, encoding="utf-8")
    return destination

def locate_unique(root: Path, name: str) -> Path:
    matches = [path for path in root.rglob(name) if path.is_file()]
    if len(matches) != 1:
        raise RuntimeError(f"Expected exactly one {name} under {root}, found {len(matches)}")
    return matches[0]

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--voices-zip", required=True, type=Path)
    parser.add_argument("--piper-wasm-package", required=True, type=Path)
    parser.add_argument("--onnxruntime-dist", required=True, type=Path)
    parser.add_argument("--output", required=True, type=Path)
    args = parser.parse_args()

    if not args.voices_zip.is_file() or sha256(args.voices_zip) != VOICE_ARCHIVE_SHA256:
        raise RuntimeError("The existing Piper English voice archive is missing or its SHA-256 does not match.")
    if not args.piper_wasm_package.is_dir() or not args.onnxruntime_dist.is_dir():
        raise RuntimeError("Pinned Piper phonemizer or ONNX Runtime package directory is missing.")

    runtime_source_path = args.output / "piper-runtime.js"
    if not runtime_source_path.is_file():
        raise RuntimeError(f"The tracked live Piper browser runtime is missing: {runtime_source_path}")
    runtime_source = runtime_source_path.read_bytes()

    if args.output.exists():
        shutil.rmtree(args.output)
    args.output.mkdir(parents=True, exist_ok=True)
    (args.output / "piper-runtime.js").write_bytes(runtime_source)

    phonemizer_js = locate_unique(args.piper_wasm_package, "piper_phonemize.js")
    phonemizer_wasm = locate_unique(args.piper_wasm_package, "piper_phonemize.wasm")
    phonemizer_data = locate_unique(args.piper_wasm_package, "piper_phonemize.data")
    ort_js = locate_unique(args.onnxruntime_dist, "ort.wasm.min.js")
    ort_simd_threaded = locate_unique(args.onnxruntime_dist, "ort-wasm-simd-threaded.wasm")
    ort_worker_module = locate_unique(args.onnxruntime_dist, "ort-wasm-simd-threaded.mjs")
    # ONNX Runtime Web dynamically imports the JSEP worker/WASM pair when the
    # SIMD threaded backend is selected. Omitting either file makes session
    # creation fail with "error loading dynamically imported module".
    ort_jsep_wasm = locate_unique(args.onnxruntime_dist, "ort-wasm-simd-threaded.jsep.wasm")
    ort_jsep_module = locate_unique(args.onnxruntime_dist, "ort-wasm-simd-threaded.jsep.mjs")

    with tempfile.TemporaryDirectory(prefix="idol-penguin-live-piper-") as temp:
        extracted = Path(temp) / "voices"
        safe_extract(args.voices_zip, extracted)
        models = []
        for model_path in sorted(extracted.rglob("*.onnx")):
            if not model_path.name.lower().startswith("en_"):
                continue
            config_path = Path(str(model_path) + ".json")
            if not config_path.is_file():
                continue
            config = json.loads(config_path.read_text(encoding="utf-8"))
            if not all(key in config for key in ("phoneme_id_map", "audio", "espeak")):
                raise RuntimeError(f"Incomplete Piper ONNX configuration: {config_path}")
            language = str((config.get("espeak") or {}).get("voice") or "")
            if not language.lower().startswith("en"):
                continue
            speaker_map = config.get("speaker_id_map") or {}
            if speaker_map:
                speakers = [{"id": int(sid), "name": str(name)} for name, sid in speaker_map.items()]
                speakers.sort(key=lambda row: (row["id"], row["name"].casefold()))
            else:
                count = int(config.get("num_speakers") or 1)
                speakers = [{"id": i, "name": f"Speaker {i + 1}"} for i in range(count)]
            model_id = model_path.name[:-5]
            model_dest = args.output / "models" / model_path.name
            config_dest = args.output / "models" / config_path.name
            copy_required(model_path, model_dest, "English Piper ONNX voice model")
            copy_required(config_path, config_dest, "matching Piper voice configuration")
            models.append({
                "id": model_id,
                "label": model_id.replace("_", " ").replace("-", " "),
                "model": "models/" + model_path.name,
                "config": "models/" + config_path.name,
                "language": language,
                "sample_rate": int((config.get("audio") or {}).get("sample_rate") or 22050),
                "speaker_count": len(speakers),
                "speakers": speakers,
                "model_size_bytes": model_dest.stat().st_size,
                "model_sha256": sha256(model_dest),
                "config_sha256": sha256(config_dest),
            })

        if not models:
            raise RuntimeError("No English Piper ONNX voice models were found in the pinned voice archive.")
        primary = next((m for m in models if "libritts_r" in m["id"].lower()), models[0])
        if primary["speaker_count"] < 5:
            raise RuntimeError("The selected English Piper model does not provide five distinct speakers for Shila, Realsifo, Silvia, Handoko and the narrator.")

        vendor = args.output / "vendor"
        copy_required(phonemizer_js, vendor / "phonemize" / "piper_phonemize.js", "Piper eSpeak phonemizer JavaScript")
        copy_required(phonemizer_wasm, vendor / "phonemize" / "piper_phonemize.wasm", "Piper eSpeak phonemizer WASM")
        copy_required(phonemizer_data, vendor / "phonemize" / "piper_phonemize.data", "complete eSpeak-ng language data")
        copy_required(ort_js, vendor / "ort" / "ort.wasm.min.js", "ONNX Runtime Web JavaScript")
        copy_required(ort_simd_threaded, vendor / "ort" / "ort-wasm-simd-threaded.wasm", "ONNX Runtime SIMD-threaded WASM")
        copy_required(ort_worker_module, vendor / "ort" / "ort-wasm-simd-threaded.mjs", "ONNX Runtime SIMD-threaded module")
        copy_required(ort_jsep_wasm, vendor / "ort" / "ort-wasm-simd-threaded.jsep.wasm", "ONNX Runtime JSEP SIMD-threaded WASM")
        copy_required(ort_jsep_module, vendor / "ort" / "ort-wasm-simd-threaded.jsep.mjs", "ONNX Runtime JSEP SIMD-threaded module")


        piper_license_dir = args.output / "source-notices" / "piper-phonemize"
        onnx_license_dir = args.output / "source-notices" / "onnxruntime-web"
        ensure_package_license(args.piper_wasm_package, piper_license_dir, "Konstantin Paulus")
        ensure_package_license(args.onnxruntime_dist.parent, onnx_license_dir, "Microsoft Corporation")

        # The NPM package publishes MIT in package metadata; preserve that notice
        # even when its tarball omits a standalone LICENSE file.
        espeak_license = Path("/usr/share/common-licenses/GPL-3")
        if espeak_license.is_file():
            copy_required(espeak_license, args.output / "source-notices" / "eSpeak-NG-GPL-3.txt", "eSpeak-NG GPL-3 license")
        voice_notices = args.output / "source-notices" / "piper-voices"
        voice_notices.mkdir(parents=True, exist_ok=True)
        copied_voice_notices = []
        for notice in extracted.rglob("*"):
            if notice.is_file() and notice.name.upper() in {
                "LICENSE", "LICENSE.MD", "MODEL_CARD", "MODEL_CARD.MD", "README.MD"
            }:
                copy_required(notice, voice_notices / notice.relative_to(extracted), "voice model attribution")
                copied_voice_notices.append(notice.name.upper())
        if not any(name in {"MODEL_CARD", "MODEL_CARD.MD"} for name in copied_voice_notices):
            raise RuntimeError("The source Piper archive contains no voice model card; refusing to ship unattributed voices.")

        catalog = {
            "schema_version": 1,
            "engine": "Piper VITS via ONNX Runtime Web + piper-phonemize/eSpeak-ng WASM",
            "runtime_synthesis": True,
            "pre_recorded_dialogue_audio": False,
            "network_required_at_runtime": False,
            "browser_file_scheme_supported": False,
            "local_server_required": True,
            "default_model": primary["id"],
            "default_speakers": {
                "shila": primary["speakers"][0]["id"],
                "realsifo": primary["speakers"][1]["id"],
                "silvia": primary["speakers"][2]["id"],
                "handoko": primary["speakers"][3]["id"],
                "narrator": primary["speakers"][4]["id"],
            },
            "models": models,
            "runtime": {
                "onnxruntime_web": "1.31.1",
                "piper_phonemize_wasm": "1.0.0",
                "wasm_threads": 1,
            "requires_cross_origin_isolation": True,
                "provider": "wasm",
            },
            "source_archive_sha256": VOICE_ARCHIVE_SHA256,
        }
        (args.output / "voice-catalog.js").write_text(
            "window.IDOL_PIPER_CATALOG = " + json.dumps(catalog, ensure_ascii=False, separators=(",", ":")) + chr(10),
            encoding="utf-8",
        )
        (args.output / "TTS-SOURCE-NOTICES.md").write_text(
            "# Live Piper TTS — bundled engines and model provenance\n\n"
            "This package synthesizes speech directly from each dialogue text at runtime. It does not contain pre-rendered dialogue voice clips.\n\n"
            "- Piper ONNX voice archive realsifo-diary-english-piper-voices-v1.zip; SHA-256 " + VOICE_ARCHIVE_SHA256 + ". English ONNX models and JSON configuration are included under models/.\n"
            "- Piper phonemizer: @diffusionstudio/piper-wasm 1.0.0, MIT; license text under source-notices/piper-phonemize/. Its eSpeak-ng phonemizer WASM and full language data are bundled locally.\n"
            "- ONNX Runtime Web 1.31.1, MIT; license text under source-notices/onnxruntime-web/. Its JavaScript and WASM runtime are bundled locally.\n"
            "- Model cards, README and license materials from the existing voice archive are preserved under source-notices/piper-voices/. Follow the model-card and dataset attribution conditions.\n"
            "- Browser phonemization and VITS inference run locally. The only server required is the included loopback-only static server at 127.0.0.1; no internet or remote service is used. file:// is not supported for WASM/model loading.\n"
            "- The local server sets COOP/COEP headers so the ONNX Runtime SIMD-threaded and JSEP WASM artifacts can run with WebAssembly SIMD and one inference thread. The complete JSEP worker and WASM pair is bundled because ONNX Runtime dynamically imports it during session initialization.\n"
            "- Generated speech PCM exists only transiently in browser memory for playback and mouth animation. It is never exported, saved, cached as a voice file, or committed.\n",
            encoding="utf-8",
        )

    asset_records = []
    for asset in sorted(path for path in args.output.rglob("*") if path.is_file()):
        if asset.name == "TTS-ASSET-MANIFEST.json":
            continue
        asset_records.append({
            "path": asset.relative_to(args.output).as_posix(),
            "size_bytes": asset.stat().st_size,
            "sha256": sha256(asset),
        })
    (args.output / "TTS-ASSET-MANIFEST.json").write_text(
        json.dumps({
            "schema_version": 1,
            "engine": "Piper VITS / ONNX Runtime Web / eSpeak-ng phonemizer WASM",
            "live_text_to_speech": True,
            "pre_recorded_dialogue_voice_files": False,
            "network_access_required_at_runtime": False,
            "loopback_server_required": True,
            "models": models,
            "assets": asset_records,
        }, indent=2, ensure_ascii=False) + chr(10),
        encoding="utf-8",
    )

    print(json.dumps({
        "models": [{"id": m["id"], "speaker_count": m["speaker_count"], "model_bytes": m["model_size_bytes"]} for m in models],
        "default_model": primary["id"],
        "pre_recorded_dialogue_audio": False,
        "runtime_synthesis": True,
        "onnxruntime_web": "1.31.1",
        "phonemizer_wasm_included": True,
    }, indent=2))

if __name__ == "__main__":
    main()
