#!/usr/bin/env python3
"""Static checks for the offline HTML5 game and its educational terminal."""
from __future__ import annotations
import re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / "game" / "index.html"
CSS = ROOT / "game" / "style.css"
JS = ROOT / "game" / "game.js"
TTS_RUNTIME = ROOT / "game" / "assets" / "tts" / "piper-runtime.js"
STORY = ROOT / "story" / "MAIN_STORY_IDOL_PINGUIN_EN.md"

class ResourceParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.resources: list[str] = []
    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        for key, value in attrs:
            if key in {"src", "href"} and value and value not in {"#", ""}:
                self.resources.append(value)

def require(condition: bool, message: str) -> None:
    if not condition:
        raise SystemExit("FAIL: " + message)

for path in (HTML, CSS, JS, TTS_RUNTIME, STORY):
    require(path.is_file(), f"required game file missing: {path.relative_to(ROOT)}")

html = HTML.read_text(encoding="utf-8")
css = CSS.read_text(encoding="utf-8")
js = JS.read_text(encoding="utf-8")
tts_runtime = TTS_RUNTIME.read_text(encoding="utf-8")
story = STORY.read_text(encoding="utf-8")

parser = ResourceParser()
parser.feed(html)
for resource in parser.resources:
    require(not resource.startswith(("http://", "https://", "//", "data:")), f"remote/inline resource must not be required: {resource}")
    require(not resource.startswith("javascript:"), "javascript: resource URI is forbidden")
require('src="./assets/vendor/three.min.js"' in html, "Three.js must be loaded from the local bundle")
require('src="./game.js"' in html and 'href="./style.css"' in html, "runtime CSS/JS must be local")
require("cdn.jsdelivr" not in html and "unpkg.com" not in html, "CDN references are forbidden")
require("@import" not in css and "fonts.googleapis.com" not in css, "stylesheet must not load remote fonts or styles")

scene_count = len(re.findall(r'\{\s*title:"[^"]+",\s*location:', js))
require(scene_count == 24, f"expected exactly 24 playable story chapters; found {scene_count}")
for character in ("shila", "realsifo", "silvia", "handoko", "penguin"):
    require(re.search(rf'\b{character}\s*:', js) is not None, f"canonical cast model missing: {character}")
for image in ("debian", "terminal", "libreoffice", "krita", "gimp", "inkscape"):
    require(re.search(rf'\b{image}\s*:', js) is not None, f"Linux reference image mapping missing: {image}")

for command in ("pwd", "ls -lah", "uname -srmo", "cat /etc/os-release", "df -h", "free -h", "lsblk -f", "ip -brief address", "systemctl --failed", "journalctl -b -p warning..alert", "apt search godot"):
    require(command in js, f"authentic GNU/Linux lesson command missing: {command}")
require("SIMULATED OUTPUT" in js and "NO COMMAND IS RUN ON YOUR COMPUTER" in js, "terminal must clearly declare that output is simulated")
require("fictional teaching data" in js and "illustrative" in js, "sample terminal output must be marked as illustrative")
require("fetch(" not in js and "XMLHttpRequest" not in js and "WebSocket(" not in js, "main game controller must not perform external network requests")
require('BASE = "./assets/tts/"' in tts_runtime, "Piper must load its engine and ONNX models from bundled relative paths only")
require("https://" not in tts_runtime and "http://" not in tts_runtime, "Piper browser runtime must not contain a remote TTS endpoint")
require("speechSynthesis" not in tts_runtime, "browser speech synthesis fallback is forbidden; use local Piper ONNX inference")
require("InferenceSession.create" in tts_runtime and "module.callMain" in tts_runtime, "authentic local ONNX VITS inference and eSpeak phonemization must be wired")
require("localStorage" in js and "saveProgressQuietly" in js, "local save support missing")
require("AudioContext" in js and "startMusic" in js, "offline procedural music support missing")
require("MeshToonMaterial" in js and "WebGLRenderer" in js, "3D renderer support missing")
require("The English story" not in js, "unexpected untranslated build note in runtime")

page_markers = re.findall(r"^## Page (\d+)\s+—", story, flags=re.MULTILINE)
require(page_markers == [str(i) for i in range(1, 25)], "English source must preserve story pages 1–24")

print("PASS: browser entry point references local runtime files only.")
print("PASS: no remote CDN, font, image, style, audio, or TTS service; Piper uses relative local WASM/model assets.")
print("PASS: all 24 English story chapters and five stable 3D cast identities are present.")
print("PASS: six authentic GNU/Linux screenshot mappings are present.")
print("PASS: all 11 real command examples are present and the terminal is simulated/read-only.")
print("PASS: local save, procedural offline music, and WebGL 3D renderer are wired.")
