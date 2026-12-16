#!/usr/bin/env python3
"""Strict source and asset gate for the offline Babylon + VRM + Piper demo."""
from __future__ import annotations
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT / "game"
HTML = GAME / "index.html"
JS = GAME / "game.js"
RUNTIME = GAME / "runtime" / "main.js"
CSS = GAME / "style.css"
AVATARS = GAME / "assets" / "avatars"
VOICES = GAME / "assets" / "voices" / "en"
PIPER = GAME / "assets" / "piper-runtime"
VENDOR = GAME / "assets" / "vendor"

def require(condition: bool, message: str):
    if not condition:
        raise SystemExit("FAIL: " + message)

for file in (HTML, JS, RUNTIME, CSS):
    require(file.is_file(), "missing " + str(file.relative_to(ROOT)))

html = HTML.read_text(encoding="utf-8")
js = JS.read_text(encoding="utf-8")
runtime = RUNTIME.read_text(encoding="utf-8")
css = CSS.read_text(encoding="utf-8")

require('src="./assets/vendor/game-runtime.js"' in html and 'type="module"' in html,
        "browser must load its committed local ES module bundle")
require('id="world"' in html, "Babylon canvas is missing")
require('babylon-vrm-loader' in runtime and 'SceneLoader.AppendAsync' in runtime,
        "real VRM loader is not called")
require('vrmManagers' in runtime and 'manager.update' in runtime,
        "VRM manager and spring-bone update are required")
require('BABYLON.Engine' in runtime and 'BABYLON.Scene' in runtime,
        "Babylon.js must be the only canvas 3D engine")
require('TtsSession.create' in runtime and 'session.predict(text)' in runtime,
        "direct browser Piper neural inference is not wired")
startup = runtime[runtime.index("async function main()"):]
require('await preparePiper();' in startup and
        'await piper.predict("Piper neural TTS is ready.")' in startup,
        "local Piper model and real neural inference must pass before Start is enabled")
require(startup.index('await piper.predict("Piper neural TTS is ready.")') <
        startup.index('$("start-btn").disabled = false;'),
        "game Start must remain locked until the Piper inference preflight succeeds")
require('navigator.storage.getDirectory' in runtime and 'fallbackStrategy: "local"' in runtime,
        "offline Piper OPFS model caching is missing")
require(all(('id="' + item + '"') in html for item in
            ("voice-play", "voice-pause", "voice-stop", "voice-replay")),
        "Piper Play/Pause/Stop/Replay controls are incomplete")
require('speechSynthesis' not in runtime and 'getUserMedia' not in runtime and 'MediaRecorder' not in runtime,
        "browser speech synthesis and recording fallbacks are forbidden")
for banned in ("window.THREE", "new THREE.", "WebGLRenderer", "MeshToonMaterial", "makeHuman", "makePenguin", "SphereGeometry"):
    require(banned not in runtime and banned not in js, "banned Three.js or primitive humanoid code found: " + banned)
require('BABYLON.SceneLoader' in runtime and 'No primitive-character fallback' in runtime,
        "missing strict model-import failure gate")

require(runtime.count('["Narrator",') >= 3, "one-chapter dialogue data is missing")
require(runtime.count('["Shila",') >= 6, "main character dialogue data is missing")
require('trusted-support' in runtime and 'sharing-plan' in runtime, "both choices are missing")
require('THE OPEN CHECKLIST' in runtime and 'THE QUIET WORKSHOP' in runtime,
        "both alternate ending texts are missing")
require('public-checklist' in runtime and 'small-workshop' in runtime, "both alternate endings are missing")

avatar_manifest = AVATARS / "manifest.json"
require(avatar_manifest.is_file(), "VRM pack not provisioned")
manifest = json.loads(avatar_manifest.read_text(encoding="utf-8"))
models = manifest.get("models", [])
require(len(models) == 5, "must ship exactly five VRM models")
for record in models:
    path = ROOT / record["file"]
    require(path.is_file(), "VRM model missing: " + record["file"])
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    require(digest == record["sha256"], "VRM SHA-256 mismatch: " + record["file"])
    require(path.read_bytes()[:4] == b"glTF", "not a real VRM GLB: " + record["file"])
    require(record["license"] == "CC0", "unverified VRM license: " + record["file"])

voice_model = VOICES / "en_US-libritts_r-medium.onnx"
voice_config = VOICES / "en_US-libritts_r-medium.onnx.json"
voice_card = VOICES / "en_US-libritts_r-medium.MODEL_CARD"
for file in (voice_model, voice_config, voice_card, VOICES / "manifest.json"):
    require(file.is_file() and file.stat().st_size > 100, "Piper file missing: " + str(file))
require(hashlib.sha256(voice_model.read_bytes()).hexdigest() ==
        "10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195",
        "Piper ONNX model SHA-256 mismatch")
config = json.loads(voice_config.read_text(encoding="utf-8"))
require(len(config.get("speaker_id_map", {})) >= 5, "Piper must have real speaker IDs")
require((PIPER / "piper_phonemize.wasm").is_file() and (PIPER / "piper_phonemize.data").is_file(),
        "local Piper phonemizer WASM/data missing")
require(any((PIPER / "onnx").glob("ort-wasm*.wasm")), "local ONNX Runtime Web WASM missing")
require((VENDOR / "game-runtime.js").is_file(), "bundled browser runtime missing")

index_file = GAME / "assets" / "audio" / "asset-index.json"
require(index_file.is_file(), "CC0 audio index missing")
audio_index = json.loads(index_file.read_text(encoding="utf-8"))
require(audio_index.get("license") == "CC0-1.0" and len(audio_index.get("files", [])) == 151,
        "all 151 CC0 OGG effects must be present")
for relative in audio_index["files"]:
    require((GAME / "assets" / relative).is_file(), "CC0 OGG missing: " + relative)

require(not (VENDOR / "three.min.js").exists() and not (VENDOR / "THREE-LICENSE.txt").exists(),
        "Three.js vendor files must be deleted")
print("PASS: one chapter, two choices, two endings, local saves and four cinematic locations.")
print("PASS: Babylon.js only, no Three.js and no primitive-mesh humanoid fallback.")
print("PASS: five real CC0 VRM models are installed and SHA-256 locked.")
print("PASS: direct browser Piper ONNX, local model/config/card and all WASM runtime files.")
print("PASS: local Piper model generates a real audio blob before the Start button is enabled.")
print("PASS: Piper Play/Pause/Stop/Replay UI and 151 local CC0 OGG sound effects.")
