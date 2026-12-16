#!/usr/bin/env python3
"""Build a self-contained, file://-launchable IDOL PINGUIN offline ZIP."""
from __future__ import annotations
import hashlib, json, shutil, subprocess, sys, urllib.request, zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build" / "offline-game"
DIST = ROOT / "dist"
OUTPUT = "IDOL-PINGUIN-OFFLINE.zip"
THREE_VERSION = "0.160.0"
THREE_URL = "https://raw.githubusercontent.com/mrdoob/three.js/r160/build/three.min.js"
THREE_LICENSE_URL = "https://raw.githubusercontent.com/mrdoob/three.js/r160/LICENSE"

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def fetch(url: str, target: Path, minimum: int = 1) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    last_error = None
    for attempt in range(1, 7):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "IDOL-PINGUIN-Offline-Builder/1.0"})
            with urllib.request.urlopen(request, timeout=90) as response:
                if response.status != 200:
                    raise RuntimeError(f"HTTP {response.status} for {url}")
                with target.open("wb") as output:
                    shutil.copyfileobj(response, output)
            if target.stat().st_size < minimum:
                raise RuntimeError(f"download is unexpectedly small: {target.stat().st_size} bytes")
            return
        except Exception as exc:
            target.unlink(missing_ok=True)
            last_error = exc
            if attempt < 6:
                import time
                time.sleep(min(attempt * 4, 20))
    raise RuntimeError(f"cannot download {url}: {last_error}")

def run_builder(path: str, workdir: Path) -> Path:
    # Existing source builders clear dist/, so preserve each ZIP immediately.
    result = subprocess.run([sys.executable, str(ROOT / path)], cwd=ROOT, text=True)
    if result.returncode:
        raise RuntimeError(f"{path} failed with exit code {result.returncode}")
    candidates = list(DIST.glob("*.zip"))
    if len(candidates) != 1:
        raise RuntimeError(f"{path} must produce exactly one ZIP; found {len(candidates)}")
    saved = workdir / candidates[0].name
    shutil.copy2(candidates[0], saved)
    return saved

def safe_extract(archive_path: Path, destination: Path) -> None:
    root = destination.resolve()
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(archive_path) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError(f"corrupt archive member: {bad}")
        for info in archive.infolist():
            name = info.filename.replace(chr(92), "/")
            relative = PurePosixPath(name)
            if relative.is_absolute() or ".." in relative.parts:
                raise RuntimeError(f"unsafe ZIP member rejected: {name}")
            mode = (info.external_attr >> 16) & 0xFFFF
            if mode and (mode & 0o170000) == 0o120000:
                raise RuntimeError(f"symbolic link rejected: {name}")
            target = (destination / Path(*relative.parts)).resolve()
            if root not in target.parents and target != root:
                raise RuntimeError(f"ZIP member escapes destination: {name}")
            if info.is_dir():
                target.mkdir(parents=True, exist_ok=True)
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with archive.open(info) as source, target.open("wb") as output:
                shutil.copyfileobj(source, output)

def copy_if_exists(source: Path, target: Path) -> None:
    if source.is_file():
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)

def main() -> None:
    if BUILD.exists():
        shutil.rmtree(BUILD)
    if DIST.exists():
        shutil.rmtree(DIST)
    BUILD.mkdir(parents=True)
    DIST.mkdir(parents=True)
    work = BUILD / "source-packs"
    work.mkdir()
    linux_zip = run_builder("tools/build_linux_reference_images.py", work)
    audio_zip = run_builder("tools/build_cc0_audio_pack.py", work)

    stage = BUILD / "package"
    stage.mkdir()
    shutil.copy2(ROOT / "game/index.html", stage / "index.html")
    shutil.copy2(ROOT / "game/style.css", stage / "style.css")
    shutil.copy2(ROOT / "game/game.js", stage / "game.js")

    vendor = stage / "assets/vendor"
    fetch(THREE_URL, vendor / "three.min.js", minimum=100_000)
    fetch(THREE_LICENSE_URL, vendor / "THREE-LICENSE.txt", minimum=500)
    vendor_text = (vendor / "three.min.js").read_text(encoding="utf-8", errors="replace")
    if "REVISION" not in vendor_text or "WebGLRenderer" not in vendor_text:
        raise RuntimeError("downloaded Three.js bundle did not pass its content check")

    linux_unpack = BUILD / "linux-unpacked"
    safe_extract(linux_zip, linux_unpack)
    linux_out = stage / "assets/images/linux"
    linux_out.mkdir(parents=True)
    image_paths = sorted(linux_unpack.glob("*.png"))
    if len(image_paths) != 6:
        raise RuntimeError(f"expected six verified GNU/Linux images, found {len(image_paths)}")
    for image in image_paths:
        if not image.read_bytes().startswith(b"\x89PNG\r\n\x1a\n"):
            raise RuntimeError(f"invalid PNG signature: {image.name}")
        shutil.copy2(image, linux_out / image.name)
    copy_if_exists(linux_unpack / "IMAGE_LICENSE_MANIFEST.json", linux_out / "IMAGE_LICENSE_MANIFEST.json")
    copy_if_exists(linux_unpack / "CREDITS_AND_LICENSES.md", stage / "THIRD_PARTY_NOTICES-LINUX-IMAGES.md")

    audio_unpack = BUILD / "audio-unpacked"
    safe_extract(audio_zip, audio_unpack)
    source_audio = audio_unpack / "library"
    ogg_files = sorted(source_audio.rglob("*.ogg"))
    if len(ogg_files) != 151:
        raise RuntimeError(f"expected 151 verified Kenney CC0 OGG files, found {len(ogg_files)}")
    audio_out = stage / "assets/audio/sfx"
    audio_out.mkdir(parents=True)
    audio_names = []
    for source in ogg_files:
        rel = source.relative_to(source_audio)
        target = audio_out / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
        audio_names.append(rel.as_posix())
    asset_index = "window.IDOL_ASSET_INDEX = " + json.dumps(
        {"audioFiles": audio_names}, ensure_ascii=False, separators=(",", ":")
    ) + ";\n"
    (stage / "assets/audio/asset-index.js").write_text(asset_index, encoding="utf-8")
    copy_if_exists(audio_unpack / "library/ASSET_MANIFEST.json", stage / "assets/audio/ASSET_MANIFEST.json")
    copy_if_exists(audio_unpack / "library/LICENSE_AND_CREDITS.md", stage / "THIRD_PARTY_NOTICES-AUDIO.md")

    copy_if_exists(ROOT / "LICENSE-CODE.md", stage / "LICENSE-CODE.md")
    copy_if_exists(ROOT / "story/MAIN_STORY_IDOL_PINGUIN_EN.md", stage / "story/MAIN_STORY_IDOL_PINGUIN_EN.md")
    copy_if_exists(ROOT / "docs/PROJECT_CONTENT_LICENSES.md", stage / "docs/PROJECT_CONTENT_LICENSES.md")
    copy_if_exists(ROOT / "docs/THIRD_PARTY_ASSET_LICENSES.md", stage / "docs/THIRD_PARTY_ASSET_LICENSES.md")
    copy_if_exists(ROOT / "docs/GNU_LINUX_SOURCEBOOK.md", stage / "docs/GNU_LINUX_SOURCEBOOK.md")
    copy_if_exists(ROOT / "README.md", stage / "README-PROJECT.md")

    notices = f"""# IDOL PINGUIN — Third-Party Notices (Offline Build)

Build timestamp: {datetime.now(timezone.utc).isoformat()}
Each component keeps its own license; there is no single blanket license.

## Game runtime and original content
- Original source code (browser runtime, CSS, build tools): MIT; see LICENSE-CODE.md.
- Original procedural character/scene designs and authored procedural music composition: CC BY-SA 4.0; attribution and ShareAlike apply to adaptations.
- The English story adaptation is CC BY-SA 4.0 and is separately marked as a translation/adaptation.
- English story adaptation: CC BY-SA 4.0, translated/adapted from the supplied 24-page story. See story/MAIN_STORY_IDOL_PINGUIN_EN.md and docs/THIRD_PARTY_ASSET_LICENSES.md.
- No network service, online API, external font, analytics, or remote media is required at runtime.

## Three.js
- Version: Three.js r160 ({THREE_VERSION}).
- License: MIT. Copyright © 2010–2023 three.js authors; full notice is in assets/vendor/THREE-LICENSE.txt.
- Upstream: https://github.com/mrdoob/three.js/tree/r160
- Local file: assets/vendor/three.min.js
- SHA-256: {sha256(vendor / "three.min.js")}

## Music and sound effects
- Background music: generated procedurally by the original game code using the browser Web Audio API; no external music recording is bundled.
- 151 Kenney UI/interface OGG sound effects: CC0 1.0 Universal, from pinned GeorgeQLe/assets-sfx-ui commit 760afd035e8fc3cd7fb5bc58d49a967649875e3e. Original license files, source README, archive metadata, and hashes are preserved in THIRD_PARTY_NOTICES-AUDIO.md and assets/audio/ASSET_MANIFEST.json.
- Each OGG SHA-256 is recorded in the manifest.

## GNU/Linux and Free Software screenshots
Six archival reference screenshots are under assets/images/linux/. Exact title, creator, source-page URL, retrieval URL, date, license, credit text, size, and SHA-256 are in IMAGE_LICENSE_MANIFEST.json and THIRD_PARTY_NOTICES-LINUX-IMAGES.md:
1. Debian 11 with GNOME — Граймс — CC BY-SA 4.0.
2. GNOME Terminal — The GNOME Project / Commons author record — GPL-2.0-or-later.
3. LibreOffice Writer, Calc, Impress and Draw — The Document Foundation — GPL-2.0-or-later.
4. Krita — KDE — GPL-3.0-or-later.
5. GIMP — HeWhoE — CC BY-SA 3.0 (selected option from the Commons page).
6. Inkscape — Vwanweb — CC BY-SA 4.0.
These are archival images, not current desktop captures.

## Other project libraries
The 300 candidate CC0 VRM models, modular environment bank, 56 Poly Haven HDRIs, and English Piper ONNX voice pack are published as separate resource releases. They are not silently assigned to the canonical cast or embedded in this browser ZIP. The runtime uses original, fixed procedural 3D character meshes and scene geometry until individually reviewed model identities are locked and tested.

## Excluded music and licenses
- NCS tracks are not included. NCS is not a Creative Commons license; games and other media outside creator video/stream permissions require a separate license. Official terms: https://ncs.io/usage-policy/terms
- No NC or ND media is included in this default redistributable package.
- Fonts use the local system sans-serif/serif stack; no third-party font file is bundled.

## Offline verification
The build verifies the screenshot archive and all 151 OGG entries, stores local copies, writes SHA-256 manifests, and references only local runtime scripts/styles/images/audio. The browser opening index.html does not need an internet connection.
"""
    (stage / "THIRD_PARTY_NOTICES.md").write_text(notices, encoding="utf-8")
    start = """IDOL PINGUIN — CHAPTER 01 DEMO
================================
This package contains exactly ONE playable chapter: "The Message at 08:13".
It is a complete short story with four cinematic scene transitions, two player choices,
and two alternate endings. The preserved 24-page source script is not a playable
multi-chapter campaign in this demo.

1. Extract this ZIP to a folder.
2. Open index.html directly in Firefox or another modern desktop browser.
3. No server, installer, account, internet connection, or build tool is required.
4. Press Enter or Right Arrow to advance dialogue. Use AUTO for timed reading.
5. Use the top-right controls for history, local save, settings, and credits.

Keep the entire extracted folder together. The in-game terminal is a safe simulation.
The Linux screenshots are archival references; their exact credits and licenses are in THIRD_PARTY_NOTICES.md.
"""
    (stage / "START-HERE.txt").write_text(start, encoding="utf-8")

    asset_records = []
    for path in sorted(stage.rglob("*")):
        if path.is_file():
            asset_records.append({"path": path.relative_to(stage).as_posix(), "size_bytes": path.stat().st_size, "sha256": sha256(path)})
    manifest = {
        "game": "IDOL PINGUIN — Chapter 01 Demo",
        "playable_chapters": 1,
        "chapter_title": "The Message at 08:13",
        "format": "Offline HTML5 / file://",
        "built_at_utc": datetime.now(timezone.utc).isoformat(),
        "three_js": {"version": THREE_VERSION, "license": "MIT", "sha256": sha256(vendor / "three.min.js")},
        "linux_reference_images": len(image_paths),
        "cc0_audio_files": len(audio_names),
        "external_runtime_requests": 0,
        "assets": asset_records,
    }
    (stage / "ASSET-MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    html = (stage / "index.html").read_text(encoding="utf-8")
    for forbidden in ("http://", "https://", "cdn.jsdelivr", "unpkg.com"):
        if forbidden in html:
            raise RuntimeError(f"remote URL found in offline HTML: {forbidden}")
    for required in ('src="./assets/vendor/three.min.js"', 'src="./game.js"', 'href="./style.css"'):
        if required not in html:
            raise RuntimeError(f"offline HTML is missing local reference: {required}")
    if "fetch(" in (stage / "game.js").read_text(encoding="utf-8"):
        raise RuntimeError("runtime must not perform fetch() requests")
    if not shutil.which("node"):
        raise RuntimeError("Node.js is required in CI to syntax-check the browser runtime")
    subprocess.run(["node", "--check", str(stage / "game.js")], check=True)

    output_zip = DIST / OUTPUT
    with zipfile.ZipFile(output_zip, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for path in sorted(stage.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(stage).as_posix())
    with zipfile.ZipFile(output_zip) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError(f"output ZIP failed integrity validation: {bad}")
        required_members = {"index.html", "style.css", "game.js", "START-HERE.txt", "THIRD_PARTY_NOTICES.md", "assets/vendor/three.min.js"}
        missing = required_members - set(archive.namelist())
        if missing:
            raise RuntimeError(f"offline ZIP is missing required files: {sorted(missing)}")
    checksum_file = Path(str(output_zip) + ".sha256")
    checksum_file.write_text(f"{sha256(output_zip)}  {output_zip.name}\n", encoding="utf-8")
    print(json.dumps({
        "archive": str(output_zip), "size_bytes": output_zip.stat().st_size,
        "sha256": sha256(output_zip), "files": len(asset_records),
        "linux_images": len(image_paths), "cc0_audio_files": len(audio_names),
        "three_js_version": THREE_VERSION,
    }, indent=2))

if __name__ == "__main__":
    main()
