#!/usr/bin/env python3
"""Acquire and validate Polygonal-Mind 100Avatars R2 + R3 (public CC0)."""
from __future__ import annotations
import argparse, concurrent.futures, hashlib, http.client, json, re, shutil, time, urllib.error, urllib.request, zipfile
from pathlib import Path

BASE = "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data"
EXPECTED = {"100avatars-r2": (101, 200), "100avatars-r3": (201, 300)}
UA = "RealsifoDiary-CC0-VRM-Asset-Acquirer/1.0"

def get_bytes(url: str, attempts: int = 9) -> bytes:
    error = None
    for attempt in range(attempts):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=120) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException) as exc:
            error = exc
            if attempt + 1 < attempts:
                time.sleep(min(2 ** attempt, 15))
    raise RuntimeError(f"Download failed: {url}: {error}")

def get_json(url: str):
    return json.loads(get_bytes(url, attempts=4).decode("utf-8"))

def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "avatar"

def validate_glb(data: bytes, filename: str) -> dict:
    if len(data) < 20 or data[:4] != b"glTF":
        raise ValueError(f"{filename}: not a GLB container")
    version = int.from_bytes(data[4:8], "little")
    declared = int.from_bytes(data[8:12], "little")
    chunk_len = int.from_bytes(data[12:16], "little")
    if version != 2 or declared != len(data) or data[16:20] != b"JSON" or chunk_len <= 0 or 20 + chunk_len > len(data):
        raise ValueError(f"{filename}: malformed GLB v2 header/chunk")
    doc = json.loads(data[20:20 + chunk_len].decode("utf-8").rstrip(" \t\r\n\0"))
    asset = doc.get("asset")
    if not isinstance(asset, dict) or not asset.get("version"):
        raise ValueError(f"{filename}: glTF asset.version missing")
    return {"glb_version": version, "gltf_asset_version": asset["version"], "extensions_used": doc.get("extensionsUsed", [])}

def fetch_inventory():
    projects = get_json(f"{BASE}/projects.json")
    selected = {}
    for pid, (first, last) in EXPECTED.items():
        project = next((p for p in projects if p.get("id") == pid), None)
        if not project or project.get("is_public") is not True or str(project.get("license", "")).upper() != "CC0":
            raise RuntimeError(f"{pid}: registry does not confirm public CC0")
        rows = get_json(f"{BASE}/avatars/{pid}.json")
        rows = [a for a in rows if a.get("project_id") == pid and a.get("is_public") is True and a.get("format", "").upper() == "VRM" and str(a.get("model_file_url", "")).startswith("https://")]
        numbers = sorted(int((a.get("metadata") or {}).get("number", -1)) for a in rows)
        if len(rows) != 100 or numbers != list(range(first, last + 1)):
            raise RuntimeError(f"{pid}: expected 100 unique VRM numbers {first}-{last}; got {numbers}")
        selected[pid] = sorted(rows, key=lambda a: int(a["metadata"]["number"]))
    return projects, selected

def download_one(task, models_dir: Path) -> dict:
    pid, item = task
    number = int(item["metadata"]["number"])
    name = str(item.get("name") or f"Avatar-{number}").strip()
    filename = f"{number:03d}_{slug(name)}.vrm"
    data = get_bytes(item["model_file_url"])
    validation = validate_glb(data, filename)
    target = models_dir / filename
    temp = target.with_suffix(".vrm.part")
    temp.write_bytes(data)
    temp.replace(target)
    return {
        "number": number, "name": name, "description": item.get("description", ""),
        "project_id": pid, "series": (item.get("metadata") or {}).get("series", pid.rsplit("-", 1)[-1].upper()),
        "file": f"models/{filename}", "format": "VRM 0.x / GLB 2.0 container",
        "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
        "source": item["model_file_url"], "validation": validation,
    }

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", required=True)
    args = parser.parse_args()
    output = Path(args.output_dir).resolve()
    if output.exists():
        shutil.rmtree(output)
    models_dir = output / "models"
    models_dir.mkdir(parents=True)
    projects, inventories = fetch_inventory()
    tasks = [(pid, item) for pid in EXPECTED for item in inventories[pid]]
    print(f"Verified registry inventory: {len(tasks)} public CC0 VRM entries.", flush=True)
    rows = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futures = {pool.submit(download_one, task, models_dir): task for task in tasks}
        for future in concurrent.futures.as_completed(futures):
            row = future.result()
            rows.append(row)
            print(f"Validated #{row['number']:03d} {row['name']}", flush=True)
    rows.sort(key=lambda a: a["number"])
    if len(rows) != 200 or len({r["number"] for r in rows}) != 200:
        raise RuntimeError("The final avatar package must contain exactly 200 unique models.")
    project_info = {}
    for p in projects:
        if p.get("id") in EXPECTED:
            project_info[p["id"]] = {k: p.get(k) for k in ("name", "creator_id", "license", "is_public", "description", "avatar_data_file")}
    (output / "avatar-manifest.json").write_text(json.dumps({
        "name": "Realsifo Diary CC0 100Avatars R2 + R3", "version": "1.0.0", "count": len(rows),
        "number_range": "101-300", "license": "CC0",
        "source_registry": "https://github.com/ToxSam/open-source-avatars",
        "projects": project_info, "avatars": rows,
    }, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (output / "LICENSE-AND-ATTRIBUTION.md").write_text(
        "# CC0 100Avatars R2 + R3\n\n"
        "The Open Source Avatars registry lists Polygonal-Mind's 100Avatars R2 and R3 as public CC0 projects. "
        "The acquisition checks those live registry flags before downloading.\n\n"
        "Registry: https://github.com/ToxSam/open-source-avatars\n"
        "R2 inventory: https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r2.json\n"
        "R3 inventory: https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/avatars/100avatars-r3.json\n\n"
        "R2 models are numbered 101-200; R3 models are numbered 201-300. Original model URLs and SHA-256 hashes are retained in avatar-manifest.json.\n\n"
        "These are generic base avatars, not official character likenesses from IDOL PINGUIN. They require selection, redesign, animation assignment, and in-game validation.\n",
        encoding="utf-8")
    (output / "README.md").write_text(
        "# Realsifo Diary — 200 Additional CC0 VRM Base Avatars\n\n"
        "This package contains 200 unique public CC0 VRM models from Polygonal-Mind 100Avatars R2 and R3 (numbers 101-300). "
        "Each file passed GLB v2 signature, file-length, JSON-chunk, and glTF asset metadata validation. "
        "The manifest records each model's source URL, size, and SHA-256.\n\n"
        "These are generic bases, not finished story-character models. Review, customize, animate, and test before assigning them to named characters.\n",
        encoding="utf-8")
    archive = output.parent / "realsifo-diary-cc0-vrm-avatars-r2-r3-v1.zip"
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(output.rglob("*")):
            if path.is_file():
                zf.write(path, path.relative_to(output.parent))
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    print(json.dumps({"archive": str(archive), "models": len(rows), "bytes": archive.stat().st_size, "sha256": digest,
        "r2": sum(1 for r in rows if r["project_id"] == "100avatars-r2"),
        "r3": sum(1 for r in rows if r["project_id"] == "100avatars-r3")}, indent=2), flush=True)

if __name__ == "__main__":
    main()
