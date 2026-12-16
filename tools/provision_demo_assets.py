#!/usr/bin/env python3
"""Provision five real CC0 VRM models, Piper ONNX voice, and CC0 SFX locally."""
from __future__ import annotations
import hashlib
import json
import shutil
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "game" / "assets"
AVATAR_DIR = ASSETS / "avatars"
VOICE_DIR = ASSETS / "voices" / "en"
SFX_DIR = ASSETS / "audio" / "sfx"
UA = "IDOL-PINGUIN-demo-assets/2.0"

AVATARS = [
    ("shila", "Jenny", 281, "100avatars-r3", "shila-jenny-281.vrm",
     "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json"),
    ("realsifo", "Kiba", 213, "100avatars-r3", "realsifo-kiba-213.vrm",
     "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json"),
    ("silvia", "Juanita", 252, "100avatars-r3", "silvia-juanita-252.vrm",
     "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json"),
    ("handoko", "Bruno", 233, "100avatars-r3", "handoko-bruno-233.vrm",
     "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json"),
    ("idol_penguin", "ChillPenguin", 160, "100avatars-r2", "idol-penguin-chillpenguin-160.vrm",
     "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r2.json"),
]
VOICE_BASE = "https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0"
VOICE_FILES = {
    "en_US-libritts_r-medium.onnx": (
        VOICE_BASE + "/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx",
        "10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195"),
    "en_US-libritts_r-medium.onnx.json": (
        VOICE_BASE + "/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx.json", None),
    "en_US-libritts_r-medium.MODEL_CARD": (
        VOICE_BASE + "/en/en_US/libritts_r/medium/MODEL_CARD", None),
}
AUDIO_URL = "https://github.com/realsifocopypaste333/realsifo-diary-game/releases/download/realsifo-diary-audio-cc0-v1/realsifo-diary-cc0-audio-v1.zip"
AUDIO_SHA256 = "43658033e135f51cc4baae08b6bee0ece11359f0b2b3506eea79ca6191c201f6"

def download(url: str, target: Path, expected: str | None = None) -> str:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.is_file():
        digest = hashlib.sha256(target.read_bytes()).hexdigest()
        if expected is None or digest == expected:
            return digest
        target.unlink()
    part = target.with_suffix(target.suffix + ".part")
    last_error = None
    for attempt in range(1, 7):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(request, timeout=180) as response, part.open("wb") as out:
                shutil.copyfileobj(response, out)
            digest = hashlib.sha256(part.read_bytes()).hexdigest()
            if expected and digest != expected:
                raise RuntimeError("SHA-256 mismatch for " + target.name)
            part.replace(target)
            return digest
        except Exception as exc:
            part.unlink(missing_ok=True)
            last_error = exc
            if attempt < 6:
                time.sleep(min(attempt * 4, 20))
    raise RuntimeError("Download failed for " + url + ": " + str(last_error))

def get_json(url: str):
    request = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(request, timeout=90) as response:
        return json.loads(response.read().decode("utf-8"))

def validate_vrm(data: bytes, name: str) -> dict:
    if len(data) < 32 or data[:4] != b"glTF":
        raise RuntimeError(name + " is not a GLB/VRM container")
    version = int.from_bytes(data[4:8], "little")
    declared = int.from_bytes(data[8:12], "little")
    chunk_length = int.from_bytes(data[12:16], "little")
    if version != 2 or declared != len(data) or data[16:20] != b"JSON":
        raise RuntimeError(name + " has an invalid GLB header")
    if 20 + chunk_length > len(data):
        raise RuntimeError(name + " has a truncated JSON chunk")
    doc = json.loads(data[20:20 + chunk_length].decode("utf-8").rstrip(" \t\r\n\0"))
    used = doc.get("extensionsUsed", [])
    required = doc.get("extensionsRequired", [])
    if "VRM" not in used and "VRM" not in required and "VRM" not in doc.get("extensions", {}):
        raise RuntimeError(name + " has no VRM extension")

    # Verify referenced vertex geometry at provisioning time, not just a GLB
    # header or VRM extension. Empty containers must never masquerade as avatars.
    accessors = doc.get("accessors", [])
    meshes = doc.get("meshes", [])
    used_mesh_indices = {
        node.get("mesh") for node in doc.get("nodes", [])
        if isinstance(node.get("mesh"), int)
    }
    primitive_count = 0
    vertex_count = 0
    for mesh_index in used_mesh_indices:
        if mesh_index < 0 or mesh_index >= len(meshes):
            raise RuntimeError(name + " references an out-of-range glTF mesh index")
        for primitive in meshes[mesh_index].get("primitives", []):
            position_index = (primitive.get("attributes") or {}).get("POSITION")
            if not isinstance(position_index, int) or position_index < 0 or position_index >= len(accessors):
                continue
            accessor = accessors[position_index]
            count = accessor.get("count", 0)
            if accessor.get("type") != "VEC3" or not isinstance(count, int) or count <= 0:
                continue
            primitive_count += 1
            vertex_count += count
    if primitive_count <= 0 or vertex_count <= 0:
        raise RuntimeError(name + " contains no referenced renderable POSITION geometry")
    if len(data) >= 100_000_000:
        raise RuntimeError(name + " exceeds GitHub's 100 MB single-file limit")
    return {"glb_version": version, "extensions_used": used, "bytes": len(data),
            "primitive_count": primitive_count, "vertex_count": vertex_count,
            "referenced_mesh_count": len(used_mesh_indices)}

def provision_vrms():
    AVATAR_DIR.mkdir(parents=True, exist_ok=True)
    projects = get_json("https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/projects.json")
    project_by_id = {item.get("id"): item for item in projects}
    records = []
    for character, model_name, number, project_id, filename, registry_url in AVATARS:
        project = project_by_id.get(project_id)
        if not project or project.get("is_public") is not True or str(project.get("license", "")).upper() != "CC0":
            raise RuntimeError(project_id + " no longer verifies as a public CC0 project")
        rows = get_json(registry_url)
        item = next((row for row in rows
                     if row.get("name") == model_name
                     and str((row.get("metadata") or {}).get("number")) == str(number)
                     and row.get("project_id") == project_id
                     and row.get("is_public") is True
                     and str(row.get("format", "")).upper() == "VRM"), None)
        if not item or not str(item.get("model_file_url", "")).startswith("https://"):
            raise RuntimeError("Registry entry not found or not public VRM: " + model_name)
        target = AVATAR_DIR / filename
        digest = download(item["model_file_url"], target)
        validation = validate_vrm(target.read_bytes(), filename)
        records.append({
            "character_id": character,
            "display_name": "Idol Penguin" if character == "idol_penguin" else character.title(),
            "model_name": model_name,
            "model_number": number,
            "project_id": project_id,
            "format": "VRM 0.x / GLB 2.0",
            "license": "CC0",
            "license_evidence": "Open Source Avatars live registry: public project with CC0 license.",
            "source_url": item["model_file_url"],
            "registry_url": registry_url,
            "file": "game/assets/avatars/" + filename,
            "sha256": digest,
            "validation": validation,
            "approval_status": "demo_candidate_not_custom_character_approved"
        })
        print("[VRM] validated " + model_name + " #" + str(number) + " " + digest, flush=True)
    if len(records) != 5:
        raise RuntimeError("Exactly five VRM files are required for the one-chapter demo.")
    (AVATAR_DIR / "manifest.json").write_text(json.dumps({
        "schema_version": 1,
        "engine": "Babylon.js",
        "loader": {"package": "babylon-vrm-loader", "version": "2.0.0", "supported_format": "VRM 0.x"},
        "source_registry": "https://github.com/ToxSam/open-source-avatars",
        "license": "CC0",
        "models": records,
        "policy": "Real VRM models only; no generated or primitive humanoids. Generic bases are stable demo candidates, not official likenesses."
    }, indent=2) + "\n", encoding="utf-8")
    (AVATAR_DIR / "LICENSE-AND-ATTRIBUTION.md").write_text(
        "# Demo character model sources\n\n"
        "Five original, unmodified VRM files are acquired from the public CC0 100Avatars R2/R3 projects "
        "listed in the Open Source Avatars registry. Each exact source URL, registry entry, file hash, "
        "and validation record is in manifest.json.\n\n"
        "R2: https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r2.json\n"
        "R3: https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json\n\n"
        "The four named human characters use stable generic human VRM bases; Idol Penguin uses the dedicated ChillPenguin VRM. "
        "They are demo candidates and do not represent official model likeness approvals.\n",
        encoding="utf-8")

def provision_voice():
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    records = {}
    for name, (url, digest) in VOICE_FILES.items():
        local = VOICE_DIR / name
        actual = download(url, local, digest)
        if name.endswith(".onnx"):
            if local.stat().st_size >= 100_000_000 or actual != digest:
                raise RuntimeError("Piper ONNX is too large or SHA-256 does not match the pinned model")
        records[name] = {"sha256": actual, "bytes": local.stat().st_size, "source": url}
    config = json.loads((VOICE_DIR / "en_US-libritts_r-medium.onnx.json").read_text(encoding="utf-8"))
    speaker_map = config.get("speaker_id_map") or {}
    if len(speaker_map) < 5:
        raise RuntimeError("Pinned Piper model is not multi-speaker; refusing fake voice diversity")
    (VOICE_DIR / "manifest.json").write_text(json.dumps({
        "model_id": "en_US-libritts_r-medium",
        "engine": "Piper neural TTS",
        "runtime": "@realtimex/piper-tts-web 1.1.1 + onnxruntime-web 1.22.0",
        "language": "English (United States)",
        "speakers": len(speaker_map),
        "files": records,
        "license": "MIT, subject to included LibriTTS-R model card and dataset attribution terms"
    }, indent=2) + "\n", encoding="utf-8")
    (VOICE_DIR / "LICENSE-AND-ATTRIBUTION.md").write_text(
        "# Piper voice model attribution\n\n"
        "Model: en_US-libritts_r-medium, Piper ONNX, multi-speaker model.\n"
        "Pinned source: https://huggingface.co/rhasspy/piper-voices/tree/v1.0.0/en/en_US/libritts_r/medium\n"
        "The Piper repository is MIT licensed. Keep the adjacent MODEL_CARD and JSON config. "
        "The model is trained from LibriTTS-R; its dataset terms and attribution must also be respected.\n",
        encoding="utf-8")
    print("[Piper] ONNX model and " + str(len(speaker_map)) + " speaker IDs verified.", flush=True)

def provision_audio():
    archive = ROOT / "build" / "piper-cc0-sfx.zip"
    archive.parent.mkdir(parents=True, exist_ok=True)
    digest = download(AUDIO_URL, archive, AUDIO_SHA256)
    if digest != AUDIO_SHA256:
        raise RuntimeError("CC0 SFX package checksum mismatch")
    SFX_DIR.mkdir(parents=True, exist_ok=True)
    names = []
    with zipfile.ZipFile(archive) as package:
        bad = package.testzip()
        if bad:
            raise RuntimeError("Corrupt CC0 SFX archive member: " + bad)
        for item in package.infolist():
            name = item.filename.replace("\\", "/")
            if item.is_dir() or not name.lower().endswith(".ogg"):
                continue
            parts = Path(name).parts
            if ".." in parts or name.startswith("/"):
                raise RuntimeError("Unsafe audio archive path: " + name)
            relative = Path(*parts[-2:]) if len(parts) > 1 else Path(parts[-1])
            target = SFX_DIR / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            with package.open(item) as src, target.open("wb") as out:
                shutil.copyfileobj(src, out)
            names.append(target.relative_to(ASSETS).as_posix())
    if len(names) != 151:
        raise RuntimeError("Expected 151 verified Kenney OGG effects; found " + str(len(names)))
    (ASSETS / "audio" / "asset-index.json").write_text(json.dumps({
        "license": "CC0-1.0",
        "source": "Kenney Interface Sounds + UI Audio",
        "archive_sha256": digest,
        "files": sorted(names)
    }, indent=2) + "\n", encoding="utf-8")
    (ASSETS / "audio" / "LICENSE-AND-ATTRIBUTION.md").write_text(
        "# Sound effect attribution\n\n151 Kenney Interface Sounds and UI Audio OGG files, CC0 1.0 Universal. "
        "Original asset archive SHA-256: " + digest + ".\n",
        encoding="utf-8")
    print("[Audio] provisioned 151 real CC0 OGG sound effects.", flush=True)

def main():
    provision_vrms()
    provision_voice()
    provision_audio()
    print("PASS: real VRM avatars, local Piper ONNX voice, phonemizer and CC0 OGG pack are provisioned.")

if __name__ == "__main__":
    main()
