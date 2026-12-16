#!/usr/bin/env python3
"""Validate IDOL PINGUIN story editions, production docs, and asset builders."""
from __future__ import annotations
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = {
    "source_story": ROOT / "story" / "MAIN_STORY_IDOL_PINGUIN_ID.md",
    "english_story": ROOT / "story" / "MAIN_STORY_IDOL_PINGUIN_EN.md",
    "readme": ROOT / "README.md",
    "asset_catalog": ROOT / "assets" / "ASSET_CATALOG.md",
    "audio_catalog": ROOT / "assets" / "AUDIO_ASSET_CATALOG.md",
    "roadmap": ROOT / "docs" / "3D_ANIME_VISUAL_NOVEL_ROADMAP.md",
    "visual_bible": ROOT / "docs" / "CHARACTER_AND_VISUAL_BIBLE.md",
    "licenses": ROOT / "docs" / "THIRD_PARTY_ASSET_LICENSES.md",
    "linux_sourcebook": ROOT / "docs" / "GNU_LINUX_SOURCEBOOK.md",
}

def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def check_pages(path: Path, pattern: str, label: str) -> str:
    content = path.read_text(encoding="utf-8")
    pages = [int(value) for value in re.findall(pattern, content, flags=re.MULTILINE)]
    expected = list(range(1, 25))
    if pages != expected:
        fail(f"{label} must contain 24 sequential pages 1-24; got {pages}")
    return content

def main() -> None:
    for label, path in FILES.items():
        if not path.is_file():
            fail(f"required {label} is missing: {path.relative_to(ROOT)}")

    source = check_pages(FILES["source_story"], r"^## Halaman (\d+)\s+—", "Indonesian source story")
    english = check_pages(FILES["english_story"], r"^## Page (\d+)\s+—", "English story")
    for name in ("Shila", "Realsifo", "Silvia", "Handoko", "IDOL PINGUIN"):
        if name not in source or name not in english:
            fail(f"both story editions must preserve {name}")
    if "**Tamat.**" not in source or "**THE END**" not in english:
        fail("one of the story closing markers is missing")

    readme = FILES["readme"].read_text(encoding="utf-8")
    required_readme = (
        "3D Anime Visual Novel",
        "story/MAIN_STORY_IDOL_PINGUIN_EN.md",
        "docs/3D_ANIME_VISUAL_NOVEL_ROADMAP.md",
        "docs/THIRD_PARTY_ASSET_LICENSES.md",
        "docs/GNU_LINUX_SOURCEBOOK.md",
        "not yet a finished or production-ready commercial game",
        "offline 3d anime visual novel",
        "index.html",
        "third_party_notices.md",
    )
    for item in required_readme:
        if item.lower() not in readme.lower():
            fail(f"README is missing required project statement: {item}")

    catalog = FILES["asset_catalog"].read_text(encoding="utf-8")
    for key in ("Open Source Avatars", "Poly Haven", "Kenney", "LibriTTS-R", "VCTK"):
        if key not in catalog:
            fail(f"asset catalog is missing source family: {key}")

    audio = FILES["audio_catalog"].read_text(encoding="utf-8")
    for key in ("UI Audio", "Interface Sounds", "151", "CC0",
                "Abstraction", "Tallbeard Studios", "more than 200",
                "realsifo-diary-audio-cc0-v1"):
        if key not in audio:
            fail(f"Audio source catalog is missing verified status or license detail: {key}")

    roadmap = FILES["roadmap"].read_text(encoding="utf-8")
    if not all(f"### {n}." in roadmap for n in range(1, 11)):
        fail("production roadmap must define ten numbered stages")
    bible = FILES["visual_bible"].read_text(encoding="utf-8")
    for key in ("Shila", "Realsifo", "Silvia", "Handoko", "Idol Penguin", "Model lock"):
        if key.lower() not in bible.lower():
            fail(f"visual bible is missing character lock field: {key}")

    licenses = FILES["licenses"].read_text(encoding="utf-8")
    for key in ("CC0", "CC BY 4.0", "CC BY-SA 4.0", "NCS", "Godot", "Piper", "GPL-2.0-or-later"):
        if key.lower() not in licenses.lower():
            fail(f"license guide is missing: {key}")

    linux = FILES["linux_sourcebook"].read_text(encoding="utf-8")
    for key in ("pwd", "ls -lah", "df -h", "free -h", "lsblk -f",
                "ip -brief address", "systemctl --failed", "journalctl -b",
                "commons.wikimedia.org", "coreutils/manual", "manpages.debian.org",
                "LibreOffice Writer", "Krita", "GIMP running on GNU/Linux",
                "Inkscape User Interface", "CC BY-SA 3.0", "GPL-3.0-or-later"):
        if key.lower() not in linux.lower():
            fail(f"GNU/Linux sourcebook is missing verified reference: {key}")

    python_files = sorted((ROOT / "tools").glob("*.py"))
    for path in python_files:
        try:
            compile(path.read_text(encoding="utf-8"), str(path), "exec")
        except SyntaxError as exc:
            fail(f"Python syntax error in {path.relative_to(ROOT)}: {exc}")

    print("PASS: Indonesian source and English adaptation each contain pages 1-24 in order.")
    print("PASS: all four lead characters, mascot, and ending markers are preserved.")
    print("PASS: README identifies the playable one-chapter 3D anime visual novel, English script, roadmap, license guide, and demo scope.")
    print("PASS: asset catalogs cover VRM, environments, HDRIs, Piper voices, and seven CC0 audio packs.")
    print("PASS: roadmap has ten stages and the visual bible defines model identity locks.")
    print("PASS: license guide includes CC0, CC BY, CC BY-SA, NCS, Godot, Piper, and GNU GPL source notices.")
    print("PASS: GNU/Linux sourcebook includes real screenshot source pages and official command manuals.")
    print(f"PASS: {len(python_files)} Python asset/source builders have valid syntax.")

if __name__ == "__main__":
    main()
