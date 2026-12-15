#!/usr/bin/env python3
"""Build licensed offline background packs for Realsifo Diary."""
from __future__ import annotations

import argparse
import concurrent.futures
import hashlib
import json
import shutil
import sys
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

USER_AGENT = "RealsifoDiary-Offline-Background-Pack/1.0"
POLYHAVEN_API = "https://api.polyhaven.com"
MAX_HDRIS = 56
MIN_HDRIS = 30

GROUPS: dict[str, tuple[str, ...]] = {
    "forest_woodland": ("forest", "woodland", "tree", "grove", "jungle", "woods", "pine", "bush"),
    "mountain_valley": ("mountain", "hill", "alps", "peak", "cliff", "rocky", "meadow", "field", "grassland", "valley"),
    "gardens_parks": ("garden", "park", "botanic", "courtyard", "patio", "terrace", "greenhouse", "yard"),
    "village_town": ("street", "town", "village", "city", "rooftop", "urban", "road", "building", "architecture", "market"),
    "water_coast": ("coast", "beach", "shore", "ocean", "sea", "lake", "river", "water", "harbor", "pier", "island"),
    "interior_halls": ("interior", "hall", "room", "house", "palace", "warehouse", "church", "chapel", "museum", "restaurant", "corridor"),
    "temple_traditional": ("temple", "shrine", "pagoda", "monastery", "asian", "chinese", "japanese", "traditional", "wooden"),
}

def http_bytes(url: str, timeout: int = 120, attempts: int = 4) -> bytes:
    last_error: Exception | None = None
    for attempt in range(attempts):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "*/*"})
            with urllib.request.urlopen(req, timeout=timeout) as response:
                return response.read()
        except (urllib.error.URLError, TimeoutError, OSError) as exc:
            last_error = exc
            if attempt + 1 < attempts:
                time.sleep(2 ** attempt)
    raise RuntimeError(f"Download failed after {attempts} attempts: {url}: {last_error}")

def http_json(url: str) -> dict:
    return json.loads(http_bytes(url, timeout=60).decode("utf-8"))

def asset_score(asset: dict, terms: tuple[str, ...]) -> int:
    name = str(asset.get("name", "")).lower()
    description = str(asset.get("description", "")).lower()
    category = str(asset.get("category", "")).lower() + " " + " ".join(asset.get("categories", []) or []).lower()
    tags = " ".join(asset.get("tags", []) or []).lower()
    score = 0
    for term in terms:
        if term in name:
            score += 5
        if term in tags:
            score += 4
        if term in category:
            score += 3
        if term in description:
            score += 1
    return score

def choose_hdris(assets: dict) -> list[tuple[str, dict, str]]:
    candidates = []
    for asset_id, asset in assets.items():
        if int(asset.get("type", -1)) != 0:
            continue
        if asset.get("prepaid") or asset.get("backplates") or asset.get("attributes", {}).get("backplates"):
            continue
        candidates.append((asset_id, asset))
    chosen = []
    seen = set()
    for group, terms in GROUPS.items():
        ranked = sorted(candidates, key=lambda pair: (asset_score(pair[1], terms), int(pair[1].get("download_count", 0) or 0)), reverse=True)
        count = 0
        for asset_id, asset in ranked:
            if asset_score(asset, terms) <= 0 or asset_id in seen:
                continue
            chosen.append((asset_id, asset, group))
            seen.add(asset_id)
            count += 1
            if count >= 8:
                break
    if len(chosen) < MAX_HDRIS:
        ranked = sorted(candidates, key=lambda pair: int(pair[1].get("download_count", 0) or 0), reverse=True)
        for asset_id, asset in ranked:
            if asset_id in seen:
                continue
            chosen.append((asset_id, asset, "additional_scenic"))
            seen.add(asset_id)
            if len(chosen) >= MAX_HDRIS:
                break
    return chosen[:MAX_HDRIS]

def download_one(item: tuple[str, dict, str], root: Path) -> dict:
    asset_id, asset, group = item
    file_info = http_json(f"{POLYHAVEN_API}/files/{asset_id}")
    hdri = file_info.get("hdri", {})
    resolution = next((r for r in ("1k", "2k", "4k") if isinstance(hdri.get(r), dict) and hdri[r].get("hdr")), None)
    if resolution is None:
        raise RuntimeError(f"No downloadable Radiance HDR format for {asset_id}")
    file_meta = hdri[resolution]["hdr"]
    payload = http_bytes(file_meta["url"])
    expected_md5 = str(file_meta.get("md5", "")).lower()
    actual_md5 = hashlib.md5(payload).hexdigest()
    if expected_md5 and actual_md5 != expected_md5:
        raise RuntimeError(f"MD5 mismatch for {asset_id}: {actual_md5} != {expected_md5}")
    destination = root / "assets" / f"{asset_id}.hdr"
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(payload)

    preview_path = None
    preview_url = asset.get("thumbnail_url")
    if preview_url:
        try:
            preview = http_bytes(preview_url, timeout=45, attempts=2)
            preview_file = root / "previews" / f"{asset_id}.webp"
            preview_file.parent.mkdir(parents=True, exist_ok=True)
            preview_file.write_bytes(preview)
            preview_path = f"previews/{asset_id}.webp"
        except Exception:
            pass

    return {
        "id": asset_id,
        "name": asset.get("name", asset_id),
        "description": asset.get("description", ""),
        "category": asset.get("category", ""),
        "categories": asset.get("categories", []),
        "tags": asset.get("tags", []),
        "group": group,
        "license": "CC0-1.0",
        "source": f"https://polyhaven.com/a/{asset_id}",
        "source_api": f"{POLYHAVEN_API}/files/{asset_id}",
        "resolution": resolution,
        "file": f"assets/{asset_id}.hdr",
        "size_bytes": len(payload),
        "md5": actual_md5,
        "sha256": hashlib.sha256(payload).hexdigest(),
        "preview": preview_path,
    }

def zip_directory(source: Path, archive: Path) -> None:
    archive.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for path in sorted(source.rglob("*")):
            if path.is_file():
                zf.write(path, str(path.relative_to(source)))

def build_polyhaven(output: Path) -> dict:
    print("Fetching official Poly Haven HDRI index...", flush=True)
    index = http_json(f"{POLYHAVEN_API}/assets?t=hdris")
    selected = choose_hdris(index)
    if len(selected) < MIN_HDRIS:
        raise RuntimeError(f"Only selected {len(selected)} HDRIs; at least {MIN_HDRIS} are required.")
    work = output / "polyhaven-work"
    if work.exists():
        shutil.rmtree(work)
    work.mkdir(parents=True)
    results = []
    errors = []
    print(f"Selected {len(selected)} panorama candidates; downloading CC0 HDR files...", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as executor:
        futures = {executor.submit(download_one, item, work): item[0] for item in selected}
        for future in concurrent.futures.as_completed(futures):
            asset_id = futures[future]
            try:
                results.append(future.result())
                print(f"Verified {asset_id}", flush=True)
            except Exception as exc:
                errors.append(f"{asset_id}: {exc}")
                print(f"Skipped {asset_id}: {exc}", flush=True)
    results.sort(key=lambda row: (row["group"], row["name"].lower()))
    if len(results) < MIN_HDRIS:
        raise RuntimeError(f"Only {len(results)} HDRIs downloaded and verified; minimum is {MIN_HDRIS}. " + "; ".join(errors[:8]))
    manifest = {
        "name": "Realsifo Diary Poly Haven 360 Backgrounds",
        "version": "1.0.0",
        "asset_type": "equirectangular Radiance HDR panoramas",
        "count": len(results),
        "license": "CC0-1.0",
        "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
        "source": "https://polyhaven.com/hdris",
        "selection": "Theme-balanced 1K-first selection; every downloaded file is checked against the MD5 supplied by the official Poly Haven API and also receives a SHA-256 entry.",
        "assets": results,
        "download_errors": errors,
    }
    (work / "manifest.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    readme = f"""# Poly Haven 360-degree Background Bank

This pack contains {len(results)} equirectangular Radiance HDR panoramas, selected for landscapes, forests, mountains, gardens, towns, water, traditional architecture and interiors.

- License: CC0 1.0 Universal for the included Poly Haven assets.
- Official catalog: https://polyhaven.com/hdris
- Official API: https://api.polyhaven.com
- Format: HDR panoramas, primarily 1K resolution, with small preview thumbnails when available.
- Integrity: each HDR file has an API-matched MD5 and a recorded SHA-256 in manifest.json.

## Runtime note

These files are 360-degree environment maps, not prebuilt walkable 3D levels. A Three.js scene can use them as equirectangular sky/background and lighting with RGBELoader. For walkable sets and modular stage geometry, use the companion Kenney medieval environment pack.

## Offline use

Keep manifest.json, assets/, and previews/ together. The final game still needs to wire these backgrounds into its stage selector and embed/package the files for the single-file offline build.
"""
    (work / "README.md").write_text(readme, encoding="utf-8")
    archive = output / "realsifo-diary-polyhaven-360-backgrounds-v1.zip"
    zip_directory(work, archive)
    shutil.rmtree(work)
    return {"archive": str(archive), "count": len(results), "bytes": archive.stat().st_size, "errors": errors}

def build_kenney(source: Path, output: Path, source_commit: str) -> dict:
    required = ["assets/kenney", "LICENSES", "manifest.json", "README.md"]
    for item in required:
        if not (source / item).exists():
            raise RuntimeError(f"Kenney source checkout is missing required path: {item}")
    with (source / "manifest.json").open("r", encoding="utf-8") as handle:
        manifest = json.load(handle)
    total = int(manifest.get("totalAssets", len(manifest.get("assets", []))))
    glb_count = sum(1 for item in manifest.get("assets", []) if item.get("fileType") == "glb")
    package = output / "kenney-work"
    if package.exists():
        shutil.rmtree(package)
    package.mkdir(parents=True)
    for item in required:
        src = source / item
        dst = package / item
        if src.is_dir():
            shutil.copytree(src, dst)
        else:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
    if (source / "tags.json").exists():
        shutil.copy2(source / "tags.json", package / "tags.json")
    readme = f"""# Kenney Medieval 3D Environment Bank

This archive bundles the upstream assets-3d-medieval collection with its source manifest and per-pack license files.

- Indexed assets: {total}
- GLB models in the upstream manifest: {glb_count}
- Source collection: https://github.com/GeorgeQLe/assets-3d-medieval
- Pinned source commit: {source_commit}
- Upstream-reported license: CC0 1.0 for all five included Kenney source packs.
- Source packs: Kenney Castle Kit, Medieval RTS, Mini Dungeon, Mini Forest, and Modular Cave Kit.
- Formats in the original collection include GLB, FBX, OBJ, MTL, PNG and SVG.

The source collection includes modular architecture, castle pieces, medieval buildings, forest pieces, dungeon/cave geometry, props and supporting textures. These are 3D scene-building assets rather than a set of finished named locations. Assemble and light them into stage presets in the game.

The original upstream README, asset manifest, tags and LICENSES files are included. Preserve these files when redistributing.
"""
    (package / "PACK_README.md").write_text(readme, encoding="utf-8")
    archive = output / "realsifo-diary-kenney-3d-environments-v1.zip"
    zip_directory(package, archive)
    shutil.rmtree(package)
    return {"archive": str(archive), "count": total, "glb_count": glb_count, "bytes": archive.stat().st_size, "source_commit": source_commit}

def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--source-dir", required=True)
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--source-commit", required=True)
    args = parser.parse_args()
    source = Path(args.source_dir).resolve()
    output = Path(args.output_dir).resolve()
    output.mkdir(parents=True, exist_ok=True)
    kenney = build_kenney(source, output, args.source_commit)
    polyhaven = build_polyhaven(output)
    report = {
        "version": "1.0.0",
        "kenney": kenney,
        "polyhaven": polyhaven,
        "total_indexed_3d_environment_assets": kenney["count"],
        "verified_360_panorama_count": polyhaven["count"],
        "release_tag": "vtuber-backgrounds-v1",
    }
    (output / "background-asset-index.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2), flush=True)
    return 0

if __name__ == "__main__":
    sys.exit(main())
