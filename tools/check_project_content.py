#!/usr/bin/env python3
"""Validate the canonical IDOL PINGUIN story and asset acquisition helpers."""
from __future__ import annotations
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STORY = ROOT / "story" / "MAIN_STORY_IDOL_PINGUIN_ID.md"
README = ROOT / "README.md"
CATALOG = ROOT / "assets" / "ASSET_CATALOG.md"

def fail(message: str) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(1)

def main() -> None:
    for required in (STORY, README, CATALOG):
        if not required.is_file():
            fail(f"required project file is missing: {required.relative_to(ROOT)}")

    story = STORY.read_text(encoding="utf-8")
    pages = [int(value) for value in re.findall(r"^## Halaman (\d+)\s+—", story, flags=re.MULTILINE)]
    expected = list(range(1, 25))
    if pages != expected:
        fail(f"main story must contain pages 1-24 in order; got {pages}")
    for name in ("Shila", "Realsifo", "Silvia", "Handoko", "IDOL PINGUIN"):
        if name not in story:
            fail(f"main story is missing expected name/title: {name}")
    if "**Tamat.**" not in story:
        fail("main story closing marker is missing")
    readme = README.read_text(encoding="utf-8")
    if "story/MAIN_STORY_IDOL_PINGUIN_ID.md" not in readme:
        fail("README does not identify the canonical main story")
    catalog = CATALOG.read_text(encoding="utf-8")
    for key in ("Open Source Avatars", "Poly Haven", "Kenney", "LibriTTS-R", "VCTK"):
        if key not in catalog:
            fail(f"asset catalog is missing expected source family: {key}")

    python_files = sorted((ROOT / "tools").glob("*.py"))
    for path in python_files:
        try:
            compile(path.read_text(encoding="utf-8"), str(path), "exec")
        except SyntaxError as exc:
            fail(f"Python syntax error in {path.relative_to(ROOT)}: {exc}")

    print("PASS: canonical story has all 24 pages in order.")
    print("PASS: all primary character names and story closing marker are present.")
    print("PASS: README points to the canonical story.")
    print("PASS: asset catalog covers avatar, environment, and voice asset families.")
    print(f"PASS: {len(python_files)} asset helper scripts have valid Python syntax.")

if __name__ == "__main__":
    main()
