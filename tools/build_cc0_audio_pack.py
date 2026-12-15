#!/usr/bin/env python3
"""Build a verified CC0 Kenney SFX pack from a pinned public GitHub mirror."""
from __future__ import annotations

import hashlib
import json
import shutil
import time
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "build" / "cc0-audio"
DIST = ROOT / "dist"
OUTPUT_NAME = "realsifo-diary-cc0-audio-v1.zip"

SOURCE_REPOSITORY = "GeorgeQLe/assets-sfx-ui"
SOURCE_COMMIT = "760afd035e8fc3cd7fb5bc58d49a967649875e3e"
SOURCE_ARCHIVE_URL = (
    "https://codeload.github.com/GeorgeQLe/assets-sfx-ui/zip/"
    + SOURCE_COMMIT
)
EXPECTED_AUDIO_FILES = 151
EXPECTED_LICENSE_FILES = {
    "kenney-interface-sounds-license.txt",
    "kenney-ui-audio-license.txt",
}
PACKS = {
    "interface-sounds": {
        "source_page": "https://kenney.nl/assets/interface-sounds",
        "advertised_count": 100,
        "license_file": "kenney-interface-sounds-license.txt",
    },
    "ui-audio": {
        "source_page": "https://kenney.nl/assets/ui-audio",
        "advertised_count": 52,
        "license_file": "kenney-ui-audio-license.txt",
    },
}

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def download(url: str, destination: Path) -> None:
    last_error: Exception | None = None
    for attempt in range(1, 7):
        try:
            request = urllib.request.Request(
                url,
                headers={"User-Agent": "IDOL-PINGUIN-CC0-Audio-Packager/1.1"},
            )
            with urllib.request.urlopen(request, timeout=120) as response:
                if response.status != 200:
                    raise RuntimeError(f"unexpected HTTP status {response.status}")
                with destination.open("wb") as output:
                    shutil.copyfileobj(response, output)
            if not zipfile.is_zipfile(destination):
                raise RuntimeError("pinned GitHub source did not return a valid ZIP archive")
            return
        except Exception as exc:
            last_error = exc
            destination.unlink(missing_ok=True)
            if attempt < 6:
                time.sleep(min(3 * attempt, 18))
    raise RuntimeError(f"failed to fetch pinned CC0 source archive: {last_error}")

def safe_extract(archive: Path, destination: Path) -> list[Path]:
    extracted: list[Path] = []
    root = destination.resolve()
    with zipfile.ZipFile(archive) as source:
        corrupt = source.testzip()
        if corrupt:
            raise RuntimeError(f"corrupt archive member: {corrupt}")
        for info in source.infolist():
            name = info.filename.replace("\\", "/")
            relative = PurePosixPath(name)
            if relative.is_absolute() or ".." in relative.parts:
                raise RuntimeError(f"unsafe archive path rejected: {name}")
            unix_mode = (info.external_attr >> 16) & 0xFFFF
            if unix_mode and (unix_mode & 0o170000) == 0o120000:
                raise RuntimeError(f"symbolic link rejected in source archive: {name}")
            target = (destination / Path(*relative.parts)).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"archive path escapes extraction root: {name}")
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with source.open(info) as src, target.open("wb") as out:
                shutil.copyfileobj(src, out)
            extracted.append(target)
    return extracted

def main() -> None:
    if WORK.exists():
        shutil.rmtree(WORK)
    if DIST.exists():
        shutil.rmtree(DIST)
    WORK.mkdir(parents=True)
    DIST.mkdir(parents=True)

    source_zip = WORK / "pinned-source.zip"
    print(f"Downloading {SOURCE_REPOSITORY} at {SOURCE_COMMIT}…", flush=True)
    download(SOURCE_ARCHIVE_URL, source_zip)
    source_archive_sha256 = sha256(source_zip)

    extracted_root = WORK / "upstream"
    extracted = safe_extract(source_zip, extracted_root)
    ogg_files = sorted(
        path for path in extracted
        if path.suffix.lower() == ".ogg"
        and "/assets/kenney/" in path.as_posix()
        and "/Audio/" in path.as_posix()
    )
    if len(ogg_files) != EXPECTED_AUDIO_FILES:
        raise RuntimeError(
            f"expected exactly {EXPECTED_AUDIO_FILES} OGG assets from pinned source; "
            f"found {len(ogg_files)}"
        )

    by_pack: dict[str, list[Path]] = {name: [] for name in PACKS}
    for source_path in ogg_files:
        normalized = source_path.as_posix()
        matched = [name for name in PACKS if f"/{name}/Audio/" in normalized]
        if len(matched) != 1:
            raise RuntimeError(f"audio asset is not inside an approved pack: {source_path}")
        by_pack[matched[0]].append(source_path)

    package = WORK / "library"
    package.mkdir()
    manifest_packs = []
    total_bytes = 0

    for pack_name, metadata in PACKS.items():
        license_candidates = [
            path for path in extracted
            if path.name == metadata["license_file"]
            and path.as_posix().endswith(f"/LICENSES/{metadata['license_file']}")
        ]
        if len(license_candidates) != 1:
            raise RuntimeError(f"missing or ambiguous original license for {pack_name}")
        original_license = license_candidates[0].read_text(encoding="utf-8", errors="strict")
        if "Creative Commons Zero" not in original_license and "CC0" not in original_license:
            raise RuntimeError(f"upstream license file does not confirm CC0 for {pack_name}")

        pack_dir = package / pack_name
        pack_dir.mkdir()
        license_copy = pack_dir / "UPSTREAM_LICENSE.txt"
        shutil.copyfile(license_candidates[0], license_copy)

        files = []
        for source_path in by_pack[pack_name]:
            destination = pack_dir / source_path.name
            shutil.copyfile(source_path, destination)
            file_hash = sha256(destination)
            size = destination.stat().st_size
            total_bytes += size
            files.append({
                "filename": destination.name,
                "path": destination.relative_to(package).as_posix(),
                "size_bytes": size,
                "sha256": file_hash,
            })

        manifest_packs.append({
            "name": pack_name,
            "official_source_page": metadata["source_page"],
            "upstream_license_file": license_copy.relative_to(package).as_posix(),
            "license": "CC0 1.0 Universal",
            "advertised_asset_count_on_official_page": metadata["advertised_count"],
            "validated_ogg_file_count": len(files),
            "files": files,
        })

    if sum(len(items) for items in by_pack.values()) != EXPECTED_AUDIO_FILES:
        raise RuntimeError("not all OGG assets were accounted for in a licensed source pack")

    upstream_readme = next(
        (path for path in extracted if path.name == "README.md" and "assets-sfx-ui-" in path.as_posix()),
        None,
    )
    if upstream_readme is None:
        raise RuntimeError("upstream README was not found")
    shutil.copyfile(upstream_readme, package / "UPSTREAM_README.md")

    manifest = {
        "name": "IDOL PINGUIN — Kenney CC0 UI Sound Effects",
        "created_utc": datetime.now(timezone.utc).isoformat(),
        "source_repository": f"https://github.com/{SOURCE_REPOSITORY}",
        "source_commit": SOURCE_COMMIT,
        "source_archive_url": SOURCE_ARCHIVE_URL,
        "source_archive_sha256": source_archive_sha256,
        "license_policy": "Only original Kenney assets whose included upstream license text explicitly states Creative Commons Zero (CC0).",
        "validated_audio_file_count": EXPECTED_AUDIO_FILES,
        "total_audio_bytes": total_bytes,
        "packs": manifest_packs,
        "runtime_status": "Source files validated and packaged; not yet curated, mixed, assigned to dialogue cues, or integrated into the game runtime.",
    }
    (package / "ASSET_MANIFEST.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    credits = [
        "# CC0 Audio Pack — Source and License Notes",
        "",
        f"Source repository: https://github.com/{SOURCE_REPOSITORY}",
        f"Pinned source commit: {SOURCE_COMMIT}",
        f"Original source archive SHA-256: {source_archive_sha256}",
        "",
        "The exact original Kenney license text is included as UPSTREAM_LICENSE.txt in each source pack.",
        "Both upstream license files expressly state Creative Commons Zero (CC0). Optional creator credit is appreciated but not required by those notices.",
        "",
        "This pack contains UI and interface sound effects only. It is not a full-length emotional music soundtrack and is not integrated into the game engine.",
        "",
    ]
    for item in manifest_packs:
        credits.extend([
            f"## {item['name']}",
            f"- Official pack page: {item['official_source_page']}",
            f"- License: {item['license']}",
            f"- Validated OGG files: {item['validated_ogg_file_count']}",
            f"- Included original notice: {item['upstream_license_file']}",
            "",
        ])
    (package / "LICENSE_AND_CREDITS.md").write_text(
        "\n".join(credits), encoding="utf-8"
    )

    output = DIST / OUTPUT_NAME
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
        for path in sorted(package.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(WORK).as_posix())

    with zipfile.ZipFile(output) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError(f"generated package ZIP failed its integrity test: {bad}")

    print(json.dumps({
        "archive": str(output),
        "archive_size_bytes": output.stat().st_size,
        "archive_sha256": sha256(output),
        "validated_audio_file_count": EXPECTED_AUDIO_FILES,
        "total_audio_bytes": total_bytes,
        "source_archive_sha256": source_archive_sha256,
        "source_commit": SOURCE_COMMIT,
        "runtime_status": manifest["runtime_status"],
    }, indent=2))

if __name__ == "__main__":
    main()
