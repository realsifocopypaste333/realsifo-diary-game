#!/usr/bin/env python3
"""Acquire and verify the free CC0 LBG VTuber candidate pack from its official itch.io page.

This is a source-audit/build-time step. It never marks models as approved.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import urllib.parse
import urllib.request
import zipfile
from http.cookiejar import CookieJar
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist" / "vtuber-model-candidates"
GAME_URL = "https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1"
ARCHIVE_NAME = "LBG_CyberFantasy_Pack1_ALL4.zip"
MAX_ARCHIVE_BYTES = 180 * 1024 * 1024
USER_AGENT = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/131 Safari/537.36"

def req(opener: urllib.request.OpenerDirector, url: str, data: bytes | None = None, referer: str | None = None):
    headers = {"User-Agent": USER_AGENT, "Accept": "*/*"}
    if data is not None:
        headers["Content-Type"] = "application/x-www-form-urlencoded"
        headers["X-Requested-With"] = "XMLHttpRequest"
    if referer:
        headers["Referer"] = referer
    request = urllib.request.Request(url, data=data, headers=headers)
    return opener.open(request, timeout=60)

def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def parse_page(html: str) -> tuple[str, list[str], list[tuple[str, str]]]:
    csrf = re.search(r'name="csrf_token"[^>]*value="([^"]+)"|csrf_token" value="([^"]+)"', html)
    token = next((g for g in csrf.groups() if g), "") if csrf else ""
    upload_ids = re.findall(r'data-upload_id="([0-9]+)"', html, re.I)
    info = []  # The first source upload is the advertised ALL4 archive.
    print("ITCH_PAGE_UPLOAD_IDS", json.dumps(upload_ids))
    if not token:
        raise RuntimeError("Could not find itch.io CSRF token.")
    return token, upload_ids, [(i, n.strip()) for i, n in info]

def safe_extract(archive: Path, destination: Path) -> None:
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive) as zf:
        bad = zf.testzip()
        if bad:
            raise RuntimeError(f"ZIP CRC failed at {bad}")
        root = destination.resolve()
        for info in zf.infolist():
            name = info.filename.replace("\\", "/")
            path = PurePosixPath(name)
            if path.is_absolute() or ".." in path.parts:
                raise RuntimeError(f"Unsafe ZIP path: {info.filename}")
            target = (destination / Path(*path.parts)).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"ZIP path escaped destination: {info.filename}")
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, target.open("wb") as dst:
                shutil.copyfileobj(src, dst)

def use_verified_cache() -> bool:
    manifest_path = OUT / "ACQUISITION-MANIFEST.json"
    if not manifest_path.is_file():
        return False
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    if manifest.get("status") != "acquired_candidate_not_approved":
        raise RuntimeError("Cached source manifest has an unexpected approval status.")
    for item in manifest.get("files", []):
        path = OUT / item["path"]
        if not path.is_file() or path.stat().st_size != item["bytes"] or sha256(path) != item["sha256"]:
            raise RuntimeError("Cached source pack failed SHA-256 verification: " + item["path"])
    model_files = [item for item in manifest.get("models", []) if item.get("model_format") == "vrm"]
    if len(model_files) < 4:
        raise RuntimeError("Cached source pack does not contain all four actual VRM files.")
    for item in model_files:
        path = OUT / item["path"]
        data = path.read_bytes()
        if data[:4] != b"glTF" or len(data) < 5_000_000:
            raise RuntimeError("Cached VRM binary is invalid: " + item["path"])
    print("SOURCE_CACHE_REUSE_PASS", "archive_sha256", manifest["archive_sha256"], "models", len(model_files))
    return True

def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if use_verified_cache():
        return
    archive = OUT / ARCHIVE_NAME
    jar = CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    print("GET official itch.io asset page:", GAME_URL)
    with req(opener, GAME_URL) as response:
        page = response.read().decode("utf-8", "replace")
    csrf, upload_ids, upload_info = parse_page(page)
    selected = next((i for i, name in upload_info if name == ARCHIVE_NAME), upload_ids[0] if upload_ids else None)
    print("Official upload IDs:", json.dumps(upload_info or [(x, "listed") for x in upload_ids]))
    print("Selected archive:", ARCHIVE_NAME, "upload_id:", selected or "provided by signed download page")

    fields = {"csrf_token": csrf}
    if selected:
        fields["upload_id"] = selected
    payload = urllib.parse.urlencode(fields).encode()
    with req(opener, GAME_URL + "/download_url", payload, GAME_URL) as response:
        signed_page = json.load(response).get("url")
    if not signed_page:
        raise RuntimeError("itch.io did not return a signed download page.")
    with req(opener, signed_page, referer=GAME_URL) as response:
        download_html = response.read().decode("utf-8", "replace")
    fresh_csrf, download_ids, _ = parse_page(download_html)
    download_id = selected or (download_ids[0] if download_ids else None)
    if not download_id:
        raise RuntimeError("itch.io signed download page and source page contained no upload ID.")
    file_payload = urllib.parse.urlencode({"csrf_token": fresh_csrf}).encode()
    with req(opener, f"{GAME_URL}/file/{download_id}", file_payload, signed_page) as response:
        cdn_url = json.load(response).get("url")
    if not cdn_url:
        raise RuntimeError("itch.io did not return a file CDN URL.")
    print("Downloading original asset archive (source-provided file; max 180 MiB).")
    with req(opener, cdn_url, referer=GAME_URL) as response:
        length = int(response.headers.get("Content-Length", "0") or 0)
        if length and length > MAX_ARCHIVE_BYTES:
            raise RuntimeError(f"Unexpected archive size {length} exceeds safety limit.")
        with archive.open("wb") as out:
            total = 0
            while True:
                block = response.read(1024 * 1024)
                if not block:
                    break
                total += len(block)
                if total > MAX_ARCHIVE_BYTES:
                    raise RuntimeError("Download exceeded safety limit.")
                out.write(block)
    if archive.stat().st_size < 10 * 1024 * 1024:
        raise RuntimeError(f"Downloaded archive unexpectedly small: {archive.stat().st_size} bytes")
    archive_hash = sha256(archive)
    print("ARCHIVE_BYTES", archive.stat().st_size)
    print("ARCHIVE_SHA256", archive_hash)

    extracted = OUT / "extracted"
    if extracted.exists():
        shutil.rmtree(extracted)
    safe_extract(archive, extracted)
    files = []
    for path in sorted(extracted.rglob("*")):
        if path.is_file():
            ext = path.suffix.lower()
            entry = {"path": path.relative_to(OUT).as_posix(), "bytes": path.stat().st_size, "sha256": sha256(path)}
            if ext in {".glb", ".vrm"}:
                entry["model_format"] = ext[1:]
            files.append(entry)
            if ext in {".glb", ".vrm"}:
                print("MODEL", json.dumps(entry, ensure_ascii=False))
    model_files = [x for x in files if x.get("model_format") in {"glb", "vrm"}]
    if len(model_files) < 4:
        raise RuntimeError(f"Expected at least 4 actual VRM/GLB files, found {len(model_files)}")
    manifest = {
        "project": "IDOL PINGUIN: ZERO TRACE",
        "source_url": GAME_URL,
        "source_creator": "sdesharches / LBG Studios",
        "source_license_claim": "CC0 1.0 Universal as stated on source page; re-verify embedded VRM metadata per model",
        "archive_name": ARCHIVE_NAME,
        "archive_bytes": archive.stat().st_size,
        "archive_sha256": archive_hash,
        "status": "acquired_candidate_not_approved",
        "models": model_files,
        "files": files,
    }
    (OUT / "ACQUISITION-MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    (OUT / "SOURCE-LICENSE-NOTICE.md").write_text(
        "# Candidate model source and license notice\n\n"
        "Source: " + GAME_URL + "\n\n"
        "Creator: sdesharches / LBG Studios.\n\n"
        "The source page states CC0 1.0 Universal and permits commercial use without required attribution. "
        "This is a candidate acquisition, not final approval. Inspect each embedded VRM metadata record, "
        "all GLB/VRM content, textures and notices before final use. Candidate files are not assigned to "
        "named characters until a human visual and rig review.\n",
        encoding="utf-8",
    )
    print("ACQUISITION_PASS", "models", len(model_files), "files", len(files))

if __name__ == "__main__":
    main()
