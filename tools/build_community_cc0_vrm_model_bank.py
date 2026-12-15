#!/usr/bin/env python3
"""Acquire all additional public CC0 VRM collections from Open Source Avatars."""
from __future__ import annotations
import argparse, concurrent.futures, hashlib, http.client, json, re, time, urllib.error, urllib.parse, urllib.request, zipfile
from pathlib import Path

BASE = "https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data"
UA = "RealsifoDiary-CC0-Community-VRM-Acquirer/1.0"
EXPECTED = {
    "grifters-squaddies": ("avatars/grifters-squaddies.json", 812),
    "toxsam": ("avatars/toxsam.json", 10),
    "halloween-rising": ("avatars/halloween-rising.json", 60),
    "xmas-chibis": ("avatars/xmas-chibis.json", 80),
    "NeonGlitch86-collection": ("avatars/NeonGlitch86.json", 12),
}
MAX_PART_MODELS = 180
MAX_PART_BYTES = 1_400_000_000

def url_candidates(url: str) -> list[str]:
    urls = [url]
    parsed = urllib.parse.urlparse(url)
    match = re.search(r"/ipfs/([a-zA-Z0-9]+)(/.*)?$", parsed.path)
    if match:
        cid, tail = match.group(1), match.group(2) or ""
        for host in ("https://gateway.pinata.cloud", "https://ipfs.io", "https://nftstorage.link", "https://dweb.link"):
            candidate = f"{host}/ipfs/{cid}{tail}"
            if candidate not in urls:
                urls.append(candidate)
    return urls

def get_bytes(url: str, timeout: int = 90, attempts: int = 6) -> bytes:
    last_error = None
    for candidate in url_candidates(url):
        for attempt in range(attempts):
            try:
                request = urllib.request.Request(
                    candidate,
                    headers={"User-Agent": UA, "Accept": "*/*", "Cache-Control": "no-cache"},
                )
                with urllib.request.urlopen(request, timeout=timeout) as response:
                    return response.read()
            except urllib.error.HTTPError as exc:
                last_error = exc
                retry_after = exc.headers.get("Retry-After") if exc.headers else None
                if exc.code == 429:
                    try:
                        delay = min(max(float(retry_after or 0), 5.0), 60.0)
                    except (TypeError, ValueError):
                        delay = min(5 * (2 ** attempt), 45)
                else:
                    delay = min(2 ** attempt, 20)
                if attempt + 1 < attempts:
                    time.sleep(delay)
            except (urllib.error.URLError, TimeoutError, OSError, http.client.HTTPException) as exc:
                last_error = exc
                if attempt + 1 < attempts:
                    time.sleep(min(2 ** attempt, 20))
    raise RuntimeError(f"All gateways failed for {url}: {last_error}")

def get_json(url: str):
    return json.loads(get_bytes(url, timeout=45, attempts=3).decode("utf-8"))

def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-") or "avatar"

def validate_vrm(data: bytes, filename: str) -> dict:
    if len(data) < 20 or data[:4] != b"glTF":
        raise ValueError(f"{filename}: missing GLB container signature or file too small")
    version = int.from_bytes(data[4:8], "little")
    declared = int.from_bytes(data[8:12], "little")
    chunk_len = int.from_bytes(data[12:16], "little")
    if version != 2 or declared != len(data) or data[16:20] != b"JSON" or chunk_len <= 0 or 20 + chunk_len > len(data):
        raise ValueError(f"{filename}: invalid GLB v2 header or JSON chunk")
    doc = json.loads(data[20:20 + chunk_len].decode("utf-8").rstrip(" \t\r\n\0"))
    asset = doc.get("asset")
    if not isinstance(asset, dict) or not asset.get("version"):
        raise ValueError(f"{filename}: glTF asset metadata missing")
    extensions = doc.get("extensionsUsed", [])
    if not any(x in extensions for x in ("VRM", "VRMC_vrm")):
        raise ValueError(f"{filename}: glTF container has no VRM extension")
    return {"glb_version": version, "gltf_asset_version": asset["version"], "vrm_extensions": [x for x in extensions if x in ("VRM", "VRMC_vrm")]}

def collect_registry():
    projects = get_json(f"{BASE}/projects.json")
    by_id = {p.get("id"): p for p in projects}
    rows = []
    project_meta = {}
    for pid, (data_file, expected_count) in EXPECTED.items():
        project = by_id.get(pid)
        if not project or project.get("is_public") is not True or str(project.get("license", "")).upper() != "CC0":
            raise RuntimeError(f"{pid}: registry does not explicitly mark it public CC0")
        items = get_json(f"{BASE}/{data_file}")
        selected = [x for x in items if x.get("project_id") == pid and x.get("is_public") is True and x.get("format", "").upper() == "VRM" and str(x.get("model_file_url", "")).startswith("https://")]
        ids = [str(x.get("id")) for x in selected]
        if len(selected) != expected_count or len(set(ids)) != expected_count:
            raise RuntimeError(f"{pid}: expected {expected_count} unique public VRM entries; found {len(selected)}")
        rows.extend((pid, project, item) for item in selected)
        project_meta[pid] = {
            "name": project.get("name"), "creator_id": project.get("creator_id"),
            "license": project.get("license"), "is_public": project.get("is_public"),
            "description": project.get("description"), "data_file": data_file,
            "registry_count": len(selected),
        }
    return project_meta, rows

def download_one(task, model_root: Path) -> dict:
    pid, project, item = task
    meta = item.get("metadata") or {}
    token = str(meta.get("token_id") or meta.get("number") or slug(str(item.get("id", "avatar"))))
    name = str(item.get("name") or f"Avatar-{token}").strip()
    filename = f"{slug(pid)}_{slug(token)}_{slug(name)}.vrm"
    data = get_bytes(item["model_file_url"])
    validation = validate_vrm(data, filename)
    folder = model_root / slug(pid)
    folder.mkdir(parents=True, exist_ok=True)
    target = folder / filename
    temp = target.with_suffix(".vrm.part")
    temp.write_bytes(data)
    temp.replace(target)
    attrs = meta.get("attributes") or []
    return {
        "project_id": pid, "collection": project.get("name"), "id": item.get("id"),
        "name": name, "description": item.get("description", ""),
        "token_id": token, "traits": attrs, "file": str(target.relative_to(model_root.parent)),
        "format": "VRM 0.x / GLB 2.0", "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "source": item["model_file_url"], "validation": validation,
    }

def write_zip(path: Path, files: list[tuple[Path, str]], manifest: dict, licenses: str):
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_STORED, allowZip64=True) as zf:
        zf.writestr("manifest.json", json.dumps(manifest, indent=2, ensure_ascii=False))
        zf.writestr("LICENSE-AND-ATTRIBUTION.md", licenses)
        for file_path, arcname in files:
            zf.write(file_path, arcname)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", required=True)
    args = parser.parse_args()
    output = Path(args.output_dir).resolve()
    output.mkdir(parents=True, exist_ok=True)
    model_root = output / "models"
    model_root.mkdir(parents=True, exist_ok=True)

    project_meta, tasks = collect_registry()
    expected_total = sum(x[1] for x in EXPECTED.values())
    print(f"Registry verified: {len(tasks)} public CC0 VRM entries across {len(EXPECTED)} collections.", flush=True)
    downloaded = []
    download_errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        futures = {pool.submit(download_one, task, model_root): task for task in tasks}
        for future in concurrent.futures.as_completed(futures):
            pid, project, item = futures[future]
            try:
                row = future.result()
                downloaded.append(row)
                print(f"Validated {row['collection']} :: {row['name']} ({row['bytes']} bytes)", flush=True)
            except Exception as exc:
                error = {"project_id": pid, "id": item.get("id"), "name": item.get("name"), "source": item.get("model_file_url"), "error": str(exc)}
                download_errors.append(error)
                print(f"UNAVAILABLE {pid} :: {item.get('name')}: {exc}", flush=True)
    downloaded.sort(key=lambda r: (r["project_id"], r["name"].lower(), r["id"] or ""))
    if not downloaded:
        raise RuntimeError("No community VRM models downloaded successfully; refusing to publish an empty package.")

    license_text = (
        "# Open Source Avatars — Community CC0 VRM Packs\n\n"
        "Every collection in this archive is checked against the registry's live projects.json and must be explicitly public with license CC0 before download.\n\n"
        "Registry: https://github.com/ToxSam/open-source-avatars\n\n"
        + "\n".join(f"- {pid}: {meta['name']} by {meta['creator_id']} — CC0. Inventory: https://raw.githubusercontent.com/ToxSam/open-source-avatars/main/data/{meta['data_file']}" for pid, meta in project_meta.items())
        + "\n\nAll VRM files are validated as GLB 2.0 containers with a VRM extension. Per-model source URLs and SHA-256 values appear in manifest.json.\n\n"
        "These are generic/community avatars, not licensed likenesses of named characters from IDOL PINGUIN. Review and redesign before assigning named story roles.\n"
    )

    # Split into release-safe archives by both model count and total input bytes.
    batches = []
    current = []
    current_bytes = 0
    for row in downloaded:
        source_path = output / row["file"]
        size = int(row["bytes"])
        if current and (len(current) >= MAX_PART_MODELS or current_bytes + size > MAX_PART_BYTES):
            batches.append(current)
            current, current_bytes = [], 0
        current.append(row)
        current_bytes += size
    if current:
        batches.append(current)

    archive_rows = []
    for index, batch in enumerate(batches, 1):
        batch_ids = {row["id"] for row in batch}
        batch_manifest = {
            "name": f"Realsifo Diary CC0 community VRM models — part {index:02d}",
            "count": len(batch),
            "models": batch,
        }
        files = [(output / row["file"], f"models/{row['project_id']}/{Path(row['file']).name}") for row in batch]
        archive = output / f"realsifo-diary-community-cc0-vrm-part-{index:02d}.zip"
        write_zip(archive, files, batch_manifest, license_text)
        if archive.stat().st_size >= 1_800_000_000:
            raise RuntimeError(f"{archive.name} exceeds the safe single-release-asset size guard")
        batch_bytes = sum(int(row["bytes"]) for row in batch)
        archive_rows.append({
            "file": archive.name, "models": len(batch), "input_bytes": batch_bytes,
            "bytes": archive.stat().st_size, "sha256": hashlib.sha256(archive.read_bytes()).hexdigest(),
            "project_counts": {pid: sum(1 for row in batch if row["project_id"] == pid) for pid in EXPECTED},
        })
        print(f"Created {archive.name}: {len(batch)} models, {archive.stat().st_size} bytes", flush=True)

    total_model_bytes = sum(int(row["bytes"]) for row in downloaded)
    root_manifest = {
        "name": "Realsifo Diary Community CC0 VRM Model Bank",
        "version": "1.0.0",
        "count": len(downloaded),
        "expected_registry_entries": expected_total,
        "download_error_count": len(download_errors),
        "download_errors": download_errors,
        "license": "CC0",
        "source_registry": "https://github.com/ToxSam/open-source-avatars",
        "collections": project_meta,
        "model_bytes_total": total_model_bytes,
        "archives": archive_rows,
        "models": downloaded,
    }
    (output / "manifest.json").write_text(json.dumps(root_manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    (output / "LICENSE-AND-ATTRIBUTION.md").write_text(license_text, encoding="utf-8")
    print(json.dumps({
        "models": len(downloaded), "expected_registry_entries": expected_total,
        "download_errors": len(download_errors), "model_bytes_total": total_model_bytes,
        "archives": archive_rows,
        "unique_sha256": len({r["sha256"] for r in downloaded}),
    }, indent=2), flush=True)

if __name__ == "__main__":
    main()
