#!/usr/bin/env python3
"""Build the offline real-VRM model preview ZIP from verified source candidates."""
from __future__ import annotations

import base64
import hashlib
import json
import re
import shutil
import subprocess
import struct
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "dist" / "vtuber-model-candidates"
SOURCE_PACK = SOURCE_ROOT / "extracted" / "LBG_CyberFantasy_Pack1"
OUTPUT = ROOT / "dist" / "IDOL-PINGUIN-OFFLINE"
ZIP_PATH = ROOT / "dist" / "IDOL-PINGUIN-OFFLINE.zip"
MODELS = {
    "Kael_Ronin": "LBG_Kael_Ronin",
    "Lyra_Archmage": "LBG_Lyra_Archmage",
    "Nova_Valkyrie": "LBG_Nova_Valkyrie",
    "Shade_Demon": "LBG_Shade_Demon",
}

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def read_glb_json(path: Path) -> dict:
    data = path.read_bytes()
    if len(data) < 20 or data[:4] != b"glTF":
        raise RuntimeError(f"Not a GLB/VRM binary: {path}")
    version, total = struct.unpack_from("<II", data, 4)
    if total != len(data) or version != 2:
        raise RuntimeError(f"Unexpected GLB header in {path}")
    offset = 12
    while offset < total:
        size, kind = struct.unpack_from("<II", data, offset)
        offset += 8
        chunk = data[offset:offset + size]
        offset += size
        if kind == 0x4E4F534A:
            return json.loads(chunk.decode("utf-8").rstrip("\x00 \t\r\n"))
    raise RuntimeError(f"No JSON chunk in {path}")

def verify_model(path: Path, expected_sha: str, label: str) -> dict:
    if not path.is_file() or path.stat().st_size < 5_000_000:
        raise RuntimeError(f"Missing or implausibly small VRM file: {path}")
    actual = sha256(path)
    if actual != expected_sha:
        raise RuntimeError(f"SHA-256 mismatch for {path.name}: {actual}")
    gltf = read_glb_json(path)
    extensions = gltf.get("extensions") or {}
    vrm = extensions.get("VRM") or {}
    meta = vrm.get("meta") or {}
    if meta.get("licenseName") != "CC0":
        raise RuntimeError(f"{path.name} embedded VRM license is not CC0.")
    if meta.get("commercialUssageName") != "Allow":
        raise RuntimeError(f"{path.name} embedded commercial-use permission is not Allow.")
    if meta.get("author") != "LBG Studios":
        raise RuntimeError(f"Unexpected VRM author in {path.name}.")
    meshes = gltf.get("meshes") or []
    nodes = gltf.get("nodes") or []
    skins = gltf.get("skins") or []
    morphs = sum(len(p.get("targets") or []) for mesh in meshes for p in mesh.get("primitives") or [])
    return {
        "candidate_id": label,
        "filename": path.name,
        "bytes": path.stat().st_size,
        "sha256": actual,
        "container": "GLB binary with embedded VRM extension",
        "vrm_extension": "VRM",
        "vrm_title": meta.get("title"),
        "vrm_author": meta.get("author"),
        "embedded_license": meta.get("licenseName"),
        "embedded_commercial_usage": meta.get("commercialUssageName"),
        "allowed_user": meta.get("allowedUserName"),
        "nodes": len(nodes),
        "skins": len(skins),
        "meshes": len(meshes),
        "facial_morph_targets": morphs,
    }

def main() -> None:
    acquisition_path = SOURCE_ROOT / "ACQUISITION-MANIFEST.json"
    if not acquisition_path.is_file():
        raise RuntimeError("Official source acquisition manifest is missing.")
    acquisition = json.loads(acquisition_path.read_text(encoding="utf-8"))
    if acquisition.get("status") != "acquired_candidate_not_approved":
        raise RuntimeError("Source model manifest is not in the expected candidate state.")
    if OUTPUT.exists():
        shutil.rmtree(OUTPUT)
    (OUTPUT / "models").mkdir(parents=True)
    (OUTPUT / "models-data").mkdir(parents=True)
    (OUTPUT / "thumbnails").mkdir()
    (OUTPUT / "licenses" / "source").mkdir(parents=True)
    (OUTPUT / "assets").mkdir()
    acquisition_models = {Path(item["path"]).name: item for item in acquisition["models"] if item.get("model_format") == "vrm"}
    verified_models = []
    for short, source_stem in MODELS.items():
        folder = SOURCE_PACK / ("LBG_" + short)
        source_vrm = folder / (source_stem + ".vrm")
        record = acquisition_models.get(source_vrm.name)
        if not record:
            raise RuntimeError(f"Acquisition manifest has no verified record for {source_vrm.name}.")
        details = verify_model(source_vrm, record["sha256"], short)
        shutil.copy2(source_vrm, OUTPUT / "models" / (short + ".vrm"))
        payload_key = short.split("_")[0].lower()
        payload_path = OUTPUT / "models-data" / (payload_key + ".js")
        encoded = base64.b64encode(source_vrm.read_bytes()).decode("ascii")
        payload_path.write_text(
            "window.ZERO_TRACE_VRM_DATA = window.ZERO_TRACE_VRM_DATA || {};\n"
            + "window.ZERO_TRACE_VRM_DATA[" + json.dumps(payload_key) + "] = " + json.dumps(encoded) + ";\n",
            encoding="ascii",
        )
        details["preview_payload_path"] = "models-data/" + payload_key + ".js"
        details["preview_payload_bytes"] = payload_path.stat().st_size
        details["preview_encoding"] = "base64-wrapped original VRM binary"
        thumbnail = folder / "thumbnail.png"
        if thumbnail.is_file():
            shutil.copy2(thumbnail, OUTPUT / "thumbnails" / (short + ".png"))
        for original_name in ("LICENCE.txt", "FICHE_BOUTIQUE.md"):
            original = folder / original_name
            if original.is_file():
                shutil.copy2(original, OUTPUT / "licenses" / "source" / (short + "-" + original_name))
        verified_models.append(details)
    shutil.copy2(SOURCE_ROOT / "SOURCE-LICENSE-NOTICE.md", OUTPUT / "licenses" / "source" / "SOURCE-LICENSE-NOTICE.md")
    shutil.copy2(ROOT / "preview-vtuber" / "index.html", OUTPUT / "index.html")
    shutil.copy2(ROOT / "preview-vtuber" / "style.css", OUTPUT / "style.css")
    shutil.copy2(ROOT / "preview-vtuber" / "scene-preview.html", OUTPUT / "scene-preview.html")
    shutil.copy2(ROOT / "preview-vtuber" / "scene-preview.js", OUTPUT / "scene-preview.js")
    chapter_path = ROOT / "story" / "zero-trace" / "chapter-01-the-impossible-upload.en.json"
    chapter_script = json.loads(chapter_path.read_text(encoding="utf-8"))
    opening_scene = chapter_script["scenes"][0]
    scene_payload = {
        "chapter_id": chapter_script["chapter_id"],
        "chapter_title": chapter_script["title"],
        "scene_id": opening_scene["scene_id"],
        "location_id": opening_scene["location_id"],
        "time": opening_scene["time"],
        "technical_boundary": chapter_script["continuity"]["technical_boundary"],
        "lines": opening_scene["lines"],
    }
    (OUTPUT / "scene-data.js").write_text(
        "window.ZERO_TRACE_SCENE = " + json.dumps(scene_payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8",
    )
    subprocess.run(["node", "--check", str(OUTPUT / "scene-data.js")], check=True)
    shutil.copy2(ROOT / "docs" / "ZERO_TRACE_VTUBER_PREVIEW_README.md", OUTPUT / "README.md")
    shutil.copy2(ROOT / "docs" / "ZERO_TRACE_VTUBER_THIRD_PARTY_NOTICES.md", OUTPUT / "THIRD_PARTY_NOTICES.md")
    shutil.copy2(ROOT / "LICENSE-CODE.md", OUTPUT / "LICENSE-CODE.md")
    three_license = ROOT / "preview-vtuber" / "node_modules" / "three" / "LICENSE"
    vrm_license = ROOT / "preview-vtuber" / "node_modules" / "@pixiv" / "three-vrm" / "LICENSE"
    if not three_license.is_file() or not vrm_license.is_file():
        raise RuntimeError("Pinned Three.js / three-vrm license files are missing from node_modules.")
    shutil.copy2(three_license, OUTPUT / "licenses" / "THREE-LICENSE.txt")
    shutil.copy2(vrm_license, OUTPUT / "licenses" / "THREE-VRM-LICENSE.txt")
    subprocess.run(["npm", "--prefix", str(ROOT / "preview-vtuber"), "run", "build"], check=True, cwd=ROOT)
    bundle = OUTPUT / "assets" / "viewer.js"
    if not bundle.is_file() or bundle.stat().st_size < 100_000:
        raise RuntimeError("Bundled offline VRM viewer was not produced.")
    # Original VRM binaries are embedded as local classic-script payloads. GLTFLoader.parse reads them from memory, avoiding file:// fetch/XHR restrictions in Firefox. The source package's Godot .glb files are 132-byte stubs and are never used.
    records = []
    for path in sorted(OUTPUT.rglob("*")):
        if path.is_file():
            records.append({
                "path": path.relative_to(OUTPUT).as_posix(),
                "bytes": path.stat().st_size,
                "sha256": sha256(path),
            })
    manifest = {
        "project": "IDOL PINGUIN: ZERO TRACE",
        "release_type": "offline real 3D VTuber preview with one playable story scene",
        "playable_scene_preview": {"scene_id": scene_payload["scene_id"], "dialogue_lines": len(scene_payload["lines"]), "interactive_timestamp_check": True, "canonical_cast_approval": "pending"},
        "entrypoint": "index.html",
        "requires_network_at_runtime": False,
        "requires_server": False,
        "source_archive_sha256": acquisition["archive_sha256"],
        "source_archive_bytes": acquisition["archive_bytes"],
        "models": verified_models,
        "files": records,
    }
    (OUTPUT / "ASSET-MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    if ZIP_PATH.exists():
        ZIP_PATH.unlink()
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(OUTPUT.rglob("*")):
            if path.is_file():
                zf.write(path, path.relative_to(OUTPUT).as_posix())
    with zipfile.ZipFile(ZIP_PATH) as zf:
        bad = zf.testzip()
        if bad:
            raise RuntimeError(f"Output ZIP CRC failed: {bad}")
    (ZIP_PATH.with_suffix(".zip.sha256")).write_text(f"{sha256(ZIP_PATH)}  {ZIP_PATH.name}\n", encoding="ascii")
    print("PREVIEW_PACKAGE_PASS")
    print("ZIP_BYTES", ZIP_PATH.stat().st_size)
    print("ZIP_SHA256", sha256(ZIP_PATH))
    print("VRM_MODELS", len(verified_models))
    for item in verified_models:
        print("VERIFIED_VRM", json.dumps(item, ensure_ascii=False))

if __name__ == "__main__":
    main()
