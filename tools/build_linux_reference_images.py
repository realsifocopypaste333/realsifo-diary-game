#!/usr/bin/env python3
"""Fetch authentic GNU/Linux/FOSS screenshots from Wikimedia Commons with license records."""
from __future__ import annotations

import hashlib
import json
import shutil
import time
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "build" / "linux-reference-images"
DIST = ROOT / "dist"

SOURCES = [
    {
        "filename": "debian-11-gnome-desktop.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d0/Debian_11_with_GNOME_desktop.png/960px-Debian_11_with_GNOME_desktop.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:Debian_11_with_GNOME_desktop.png",
        "title": "Debian 11 with GNOME desktop",
        "creator": "Граймс",
        "date": "2021-08-15",
        "license": "Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)",
        "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "credit": "Debian 11 with GNOME desktop, by Граймс, Wikimedia Commons, CC BY-SA 4.0. Link the file page and license and identify crops or annotations.",
    },
    {
        "filename": "gnome-terminal-archival.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Screenshot-gnome_terminal.png/960px-Screenshot-gnome_terminal.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:Screenshot-gnome_terminal.png",
        "title": "GNOME Terminal archival screenshot",
        "creator": "The GNOME Project (Commons file-page author record; file history records Chomwitt)",
        "date": "2007-09",
        "license": "GNU General Public License, version 2 or later (GPL-2.0-or-later), as shown on Commons",
        "license_url": "https://www.gnu.org/licenses/old-licenses/gpl-2.0.html",
        "credit": "GNOME Terminal archival screenshot, The GNOME Project / Commons author record, Wikimedia Commons, GPL-2.0-or-later. Retain the license notice and source link.",
    },
    {
        "filename": "libreoffice-writer-calc-impress-draw.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/LibreOffice_Writer%2C_Calc%2C_Impress_and_Draw.png/960px-LibreOffice_Writer,_Calc,_Impress_and_Draw.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:LibreOffice_Writer,_Calc,_Impress_and_Draw.png",
        "title": "LibreOffice Writer, Calc, Impress and Draw",
        "creator": "The Document Foundation (Commons author record)",
        "date": "2017-03-15",
        "license": "GNU General Public License version 2 or later (GPL-2.0-or-later), as shown on Commons",
        "license_url": "https://www.gnu.org/licenses/old-licenses/gpl-2.0.html",
        "credit": "LibreOffice Writer, Calc, Impress and Draw screenshot, The Document Foundation, Wikimedia Commons, GPL-2.0-or-later. Keep this credit and source-page link.",
    },
    {
        "filename": "krita-screenshot.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f7/Krita_screenshot.png/960px-Krita_screenshot.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:Krita_screenshot.png",
        "title": "Krita screenshot",
        "creator": "KDE",
        "date": "2019-07-07",
        "license": "GNU General Public License version 3 or later (GPL-3.0-or-later), as shown on Commons",
        "license_url": "https://www.gnu.org/licenses/gpl-3.0.html",
        "credit": "Krita screenshot, KDE, Wikimedia Commons, GPL-3.0-or-later. Keep this credit and source-page link.",
    },
    {
        "filename": "gimp-screenshot.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/GIMP_screenshot.png/960px-GIMP_screenshot.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:GIMP_screenshot.png",
        "title": "GIMP running on GNU/Linux",
        "creator": "HeWhoE",
        "date": "2012-11-05 (Commons summary date; current file revision 2014-10-29)",
        "license": "Creative Commons Attribution-ShareAlike 3.0 Unported (CC BY-SA 3.0) option selected from the alternatives listed on Commons",
        "license_url": "https://creativecommons.org/licenses/by-sa/3.0/",
        "credit": "GIMP screenshot, by HeWhoE, Wikimedia Commons, CC BY-SA 3.0. Link the file page and license and identify any modifications.",
    },
    {
        "filename": "inkscape-user-interface.png",
        "url": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/42/Inkscape_User_Interface.png/960px-Inkscape_User_Interface.png",
        "source_page": "https://commons.wikimedia.org/wiki/File:Inkscape_User_Interface.png",
        "title": "Inkscape User Interface",
        "creator": "Vwanweb",
        "date": "2016-08-11",
        "license": "Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)",
        "license_url": "https://creativecommons.org/licenses/by-sa/4.0/",
        "credit": "Inkscape User Interface, by Vwanweb, Wikimedia Commons, CC BY-SA 4.0. Link the file page and license and identify any modifications.",
    },
]

def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()

def fetch(source: dict, target: Path) -> None:
    last_error = None
    for attempt in range(1, 9):
        try:
            request = urllib.request.Request(
                source["url"],
                headers={"User-Agent": "IDOL-PINGUIN-Linux-Reference-Pack/1.2 (https://github.com/realsifocopypaste333/realsifo-diary-game)"},
            )
            with urllib.request.urlopen(request, timeout=90) as response, target.open("wb") as output:
                if response.status != 200:
                    raise RuntimeError(f"HTTP {response.status}")
                shutil.copyfileobj(response, output)
            with target.open("rb") as handle:
                header = handle.read(8)
            valid_png = header.startswith(b"\x89PNG\r\n\x1a\n")
            valid_jpeg = header.startswith(b"\xff\xd8\xff")
            if target.stat().st_size < 10_000 or not (valid_png or valid_jpeg):
                raise RuntimeError("response is not a valid PNG/JPEG image")
            return
        except Exception as exc:
            last_error = exc
            target.unlink(missing_ok=True)
            if attempt < 8:
                retry_after = exc.headers.get("Retry-After") if getattr(exc, "headers", None) else None
                try:
                    delay = min(max(float(retry_after), 10.0), 120.0) if retry_after else min(12 * (2 ** (attempt - 1)), 120)
                except (TypeError, ValueError):
                    delay = min(12 * (2 ** (attempt - 1)), 120)
                print(f"Retry {attempt}/8 for {source['filename']} after {delay:.0f}s: {exc}", flush=True)
                time.sleep(delay)
    raise RuntimeError(f"unable to retrieve {source['filename']}: {last_error}")

def main() -> None:
    if WORK.exists():
        shutil.rmtree(WORK)
    if DIST.exists():
        shutil.rmtree(DIST)
    WORK.mkdir(parents=True)
    DIST.mkdir(parents=True)
    records = []
    for source in SOURCES:
        target = WORK / source["filename"]
        fetch(source, target)
        records.append({
            **source,
            "size_bytes": target.stat().st_size,
            "sha256": sha256(target),
        })
        print(f"Validated {target.name}: {target.stat().st_size} bytes", flush=True)

    manifest = {
        "created_utc": datetime.now(timezone.utc).isoformat(),
        "purpose": "Authentic archival GNU/Linux and Free Software application screenshots for IDOL PINGUIN learning scenes.",
        "warning": (
            "Screenshots are historical references, not current captures of the player's system. "
            "The 2007 GNOME Terminal screenshot contains an old root shell session and must not "
            "be used to teach routine root-shell work. Check visible application versions before describing them."
        ),
        "assets": records,
    }
    (WORK / "IMAGE_LICENSE_MANIFEST.json").write_text(
        json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    credits = [
        "# GNU/Linux and Free Software Reference Image Credits",
        "",
        "Each image is downloaded from its original Wikimedia Commons upload URL. The exact source page, creator record, license, credit, and SHA-256 are recorded below and in IMAGE_LICENSE_MANIFEST.json.",
        "",
    ]
    for asset in records:
        credits.extend([
            f"## {asset['title']}",
            f"- Creator: {asset['creator']}",
            f"- Date: {asset['date']}",
            f"- Retrieved Wikimedia URL: {asset['url']}",
            f"- Source page: {asset['source_page']}",
            f"- License: {asset['license']}",
            f"- License text: {asset['license_url']}",
            f"- Required credit: {asset['credit']}",
            f"- Size: {asset['size_bytes']} bytes",
            f"- SHA-256: {asset['sha256']}",
            "",
        ])
    (WORK / "CREDITS_AND_LICENSES.md").write_text(
        "\n".join(credits), encoding="utf-8"
    )

    output = DIST / "realsifo-diary-linux-reference-images-v1.zip"
    with zipfile.ZipFile(output, "w", zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
        for path in sorted(WORK.iterdir()):
            if path.is_file():
                archive.write(path, path.name)
    with zipfile.ZipFile(output) as archive:
        corrupt = archive.testzip()
        if corrupt:
            raise RuntimeError(f"generated ZIP is corrupt: {corrupt}")

    print(json.dumps({
        "archive": str(output),
        "size_bytes": output.stat().st_size,
        "sha256": sha256(output),
        "image_count": len(records),
        "filenames": [asset["filename"] for asset in records],
    }, indent=2))

if __name__ == "__main__":
    main()
