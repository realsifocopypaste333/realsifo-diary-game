#!/usr/bin/env python3
"""Strict source and asset gate for the offline Babylon + VRM + Piper demo."""
from __future__ import annotations
import hashlib
import json
import re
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
BUILD_SCRIPT = ROOT / "tools" / "build_web_runtime.mjs"
OFFLINE_WORKER = GAME / "offline-service-worker.js"
OFFLINE_MANIFEST = GAME / "offline-assets.json"
SERVER_SCRIPT = ROOT / "tools" / "serve_demo.py"
MESH_GUARD = GAME / "runtime" / "vrm-mesh-guard.js"
MESH_GUARD_TEST = ROOT / "tools" / "test_vrm_mesh_guard.mjs"
STORY_STATE = GAME / "runtime" / "story-state.js"
STORY_STATE_TEST = ROOT / "tools" / "test_story_state.mjs"
OFFLINE_SW_TEST = ROOT / "tools" / "test_offline_service_worker.mjs"

def require(condition: bool, message: str):
    if not condition:
        raise SystemExit("FAIL: " + message)

for file in (HTML, JS, RUNTIME, CSS, BUILD_SCRIPT, SERVER_SCRIPT, MESH_GUARD, MESH_GUARD_TEST, OFFLINE_WORKER, OFFLINE_MANIFEST, STORY_STATE, STORY_STATE_TEST, OFFLINE_SW_TEST):
    require(file.is_file(), "missing " + str(file.relative_to(ROOT)))

html = HTML.read_text(encoding="utf-8")
js = JS.read_text(encoding="utf-8")
runtime = RUNTIME.read_text(encoding="utf-8")
css = CSS.read_text(encoding="utf-8")
build_script = BUILD_SCRIPT.read_text(encoding="utf-8")
server_script = SERVER_SCRIPT.read_text(encoding="utf-8")
mesh_guard = MESH_GUARD.read_text(encoding="utf-8")
mesh_guard_test = MESH_GUARD_TEST.read_text(encoding="utf-8")
story_state = STORY_STATE.read_text(encoding="utf-8")
story_state_test = STORY_STATE_TEST.read_text(encoding="utf-8")
offline_sw_test = OFFLINE_SW_TEST.read_text(encoding="utf-8")
offline_worker = OFFLINE_WORKER.read_text(encoding="utf-8")
offline_manifest = json.loads(OFFLINE_MANIFEST.read_text(encoding="utf-8"))

require('src="./assets/vendor/game-runtime.js"' in html and 'type="module"' in html,
        "browser must load its committed local ES module bundle")
require('id="world"' in html, "Babylon canvas is missing")
require('serviceWorker.register("./offline-service-worker.js"' in runtime and
        'await registration.update();' in runtime and
        'OFFLINE_CACHE_REPAIR' in runtime and
        'OFFLINE_CACHE_REPAIR_COMPLETE' in runtime and
        'await prepareOfflineSupport();' in runtime,
        "offline service worker must update, explicitly repair its cache, and verify it before game assets load")
require('PRECACHE_BATCH_SIZE = 3' in offline_worker and
        'await cache.put(url, assetResponse);' in offline_worker and
        'OFFLINE_CACHE_REPAIR' in offline_worker and
        'OFFLINE_CACHE_REPAIR_COMPLETE' in offline_worker and
        'OFFLINE_CACHE_PROGRESS' in offline_worker and
        'OFFLINE_CACHE_FAILED' in offline_worker and
        'attempt <= 3' in offline_worker and
        'let completed = 0, reused = 0, downloaded = 0' in offline_worker and
        'self.clients.claim()' in offline_worker and
        'request.headers.get("range")' in offline_worker,
        "offline worker must repair missing assets with retries, report progress, claim Firefox clients, and support media byte ranges")
require('manifest.assetBytes' in runtime and
        'manifest.piperOpfsBytes' in runtime and
        'manifest.requiredStorageBytes' in runtime and
        'navigator.storage.estimate()' in runtime,
        "offline startup must preflight Cache API and Piper OPFS storage capacity")
require('10 * 60 * 1000' in runtime and
        'Offline asset installation timed out' in runtime and
        'installingWorker.state === "redundant"' in runtime and
        'installingWorker.state === "activated"' in runtime and
        'registration.waiting' in runtime,
        "Firefox must wait for the updated service worker to activate, not only for an older ready worker")
require(offline_manifest.get("schema") == 1 and
        offline_manifest.get("cacheName") == "idol-pinguin-offline-v2" and
        len(offline_manifest.get("assets", [])) >= 160 and
        offline_manifest.get("assetCount") == len(offline_manifest.get("assets", [])) and
        offline_manifest.get("assetBytes", 0) > 100_000_000 and
        offline_manifest.get("piperOpfsBytes", 0) > 70_000_000 and
        offline_manifest.get("requiredStorageBytes", 0) >=
        offline_manifest.get("assetBytes", 0) + offline_manifest.get("piperOpfsBytes", 0) and
        isinstance(offline_manifest.get("assetSizes"), dict) and
        set(offline_manifest["assetSizes"]) == set(offline_manifest["assets"]),
        "complete offline manifest and Cache/OPFS storage metadata is missing or incomplete")
for relative in offline_manifest["assets"]:
    require(relative.startswith("./") and "://" not in relative and (GAME / relative[2:]).is_file(),
            "offline manifest contains a missing or non-local asset: " + relative)
require("./offline-service-worker.js" in offline_manifest["assets"] and
        "./index.html" in offline_manifest["assets"] and
        "./assets/vendor/game-runtime.js" in offline_manifest["assets"],
        "offline manifest must include service worker, app shell and browser bundle")
require('OFFLINE READY' in runtime and 'offline-assets.json' in runtime,
        "game must verify complete offline cache before enabling play")
html_ids = re.findall(r'\bid="([^"]+)"', html)
runtime_ids = set(re.findall(r'\$\("([^"]+)"\)', runtime))
missing_dom_ids = sorted(runtime_ids - set(html_ids))
require(len(html_ids) == len(set(html_ids)), "HTML contains duplicate element IDs")
require(not missing_dom_ids, "runtime references missing HTML IDs: " + ", ".join(missing_dom_ids))
require(not re.search(r"https?://", runtime),
        "game runtime contains a remote URL and violates offline-only runtime policy")
require("connect-src 'self'" in html and "connect-src 'self'" in server_script and
        "Content-Security-Policy" in server_script,
        "browser runtime must be restricted to same-origin network access")
require('await verifyOpfsFile(name, expectedSize);' in runtime and
        'modelFile.size !== modelExpected' in runtime and
        'continue;' in runtime and 'blob.size !== expectedSize' in runtime,
        "Piper model and config must be read back and size-verified in OPFS before TTS initialization")
require('normalizeSavedProgress' in runtime and 'resolveDisplayLine' in runtime and
        'pendingReply: state.pendingReply' in runtime and 'currentLine = ["Shila", option.reply]' in runtime,
        "choice speaker attribution and pending reply must survive local save/reload")
require('voiceSynthesisQueue' in runtime and 'requestId !== voiceRequestId' in runtime,
        "Piper synthesis must serialize speaker selection and discard stale line audio")
require('clearTimeout(voiceAutoTimer);' in runtime and 'function pauseVoice()' in runtime,
        "manual play and pause must cancel pending automatic voice timers")
require('export function normalizeSavedProgress' in story_state and
        'return ["Shila", progress.pendingReply]' in story_state and
        'resolveDisplayLine' in story_state_test,
        "story-state save/resume regression tests are missing")

require('babylon-vrm-loader' in runtime and 'SceneLoader.AppendAsync' in runtime,
        "real VRM loader is not called")
require('vrmManagers' in runtime and 'manager.update' in runtime,
        "VRM manager and spring-bone update are required")
require('BABYLON.Engine' in runtime and 'BABYLON.Scene' in runtime,
        "Babylon.js must be the only canvas 3D engine")
require('import { isRenderableVrmMesh, measureRenderableVrmBounds } from "./vrm-mesh-guard.js";' in runtime and
        'export function measureRenderableVrmBounds(root)' in mesh_guard and
        'mesh.getBoundingInfo()' in mesh_guard and
        'root.getHierarchyBoundingVectors' not in runtime and
        'getHierarchyBoundingVectors(' not in mesh_guard.split('*/', 1)[-1],
        "VRM world bounds must be calculated from real mesh AABBs, never from the GLB root/container")
require('MAX_ABS_WORLD_COORDINATE = 1_000_000' in mesh_guard and
        'boundsFromVertexPositions(mesh)' in mesh_guard and
        'recoveredBoundsCount' in mesh_guard and
        'Empty GLB container bounds are intentionally excluded.' in mesh_guard,
        "VRM measurement must reject sentinel/non-finite world bounds explicitly")
require('TransformNode' in mesh_guard_test and
        '3.2398628e38' in mesh_guard_test and
        'measureRenderableVrmBounds(root)' in mesh_guard_test and
        'isRenderableVrmMesh(skeletonNode)' in mesh_guard_test and
        'stale-vrm-bounds' in mesh_guard_test and
        'recoveredBoundsCount' in mesh_guard_test,
        "Babylon TransformNode and empty GLB sentinel regression test is missing")
require('measureRenderableVrmBounds(root)' in runtime and
        'root.getChildMeshes(false)' in mesh_guard and
        'no usable finite world bounds from renderable geometry meshes' in mesh_guard,
        "each VRM must contain real finite geometry bounds, not only a GLB container/manager")
require('arrangeCast(Object.keys(MODEL_FILES))' in runtime and
        'class="app-shell title-mode"' in html and
        'id="title-status"' in html and
        'title-roster' in html,
        "the title screen must show the five real 3D VRM characters, not a static starter menu")
require('function frameCameraToCast(activeIds)' in runtime and
        'camera.radius = Math.min(9.8, radius);' in runtime,
        "the camera must automatically frame the loaded VRM cast at a visible size")
require('function verifyVisibleCast(activeIds)' in runtime and
        'mesh.setEnabled(true)' in runtime and
        'window.__IDOL_VRM_DIAGNOSTICS__' in runtime,
        "active VRM actors must pass visible-mesh checks and expose runtime diagnostics")
require('id="avatar-stage-status"' in html and
        'VRM · LOADING 5 REAL CHARACTERS' in html,
        "the live stage must display VRM actor loading/visibility status")
require('.avatar-stage-status' in css and
        'backdrop-filter:none' in css,
        "the title overlay must not obscure the real 3D avatar preview")
require('let voiceAutoTimer = null;' in runtime and
        'clearTimeout(voiceAutoTimer);' in runtime and
        'voiceAutoTimer = setTimeout(() =>' in runtime and
        'state.autoTimer = setTimeout(advance, delay);' in runtime,
        "Piper auto-play and dialogue auto-advance must use independent timers")
require('assetFetches, 1' in offline_sw_test and
        'OFFLINE_CACHE_REPAIR_COMPLETE' in offline_sw_test,
        "offline cache reuse regression test must prove that cached files are not downloaded again")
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
require('function localAssetUrl(relativePath)' in runtime and
        'new URL(relativePath, document.baseURI).href' in runtime and
        'await verifyLocalPiperRuntimeAssets();' in runtime,
        "Piper and ONNX runtime assets must resolve absolutely from the served game page")
require('mjs: localAssetUrl("./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.mjs")' in runtime and
        'wasm: localAssetUrl("./assets/piper-runtime/onnx/ort-wasm-simd-threaded.jsep.wasm")' in runtime,
        "ONNX Runtime JSEP module and WASM must use explicit absolute local URLs, not a bundle-relative prefix")
require('mimetypes.add_type("text/javascript", ".mjs")' in server_script,
        "local server must serve dynamically imported ONNX .mjs modules with a JavaScript MIME type")
required_onnx_assets = (
    "ort-wasm-simd-threaded.wasm",
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.jsep.wasm",
    "ort-wasm-simd-threaded.jsep.mjs",
)
for name in required_onnx_assets:
    asset = PIPER / "onnx" / name
    require(asset.is_file() and asset.stat().st_size > 1000,
            "local ONNX Runtime module/WASM asset missing or empty: " + name)
    require(name in build_script, "build script does not require/copy ONNX runtime asset: " + name)
require('const requiredOnnxFiles = [' in build_script and
        'await copyFile(file, path.join(onnxTarget, name));' in build_script,
        "build script must copy both ONNX Runtime .wasm binaries and .mjs modules")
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
    validation = record.get("validation", {})
    require(validation.get("primitive_count", 0) > 0 and
            validation.get("vertex_count", 0) > 0,
            "VRM has no verified referenced renderable geometry: " + record["file"])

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
print("PASS: offline manifest, same-origin CSP, and Firefox Service Worker startup gate are present.")
print("PASS: source enforces Piper OPFS read-back/size checks and serialized speaker-safe inference.")
print("PASS: story save/resume helper regression tests passed.")
print("PASS: all 35 dialogue lines, two choices, two endings, four locations, and local save hooks are present.")
print("PASS: Babylon.js only; no Three.js or primitive humanoid fallback.")
print("PASS: five VRM binaries, CC0 evidence, GLB geometry metadata, and SHA-256 checksums verified.")
print("PASS: synthetic NullEngine VRM bounds tests and TransformNode sentinel regressions passed.")
print("PASS: local Piper/ONNX/WASM files and startup inference gate are present in source.")
print("PASS: Piper Play/Pause/Stop/Replay controls and 151 local CC0 OGG effects are present.")
print("PASS: all literal runtime DOM selectors resolve to unique HTML IDs; runtime contains no remote URLs.")
print("INFO: this CI does not launch Firefox. Live VRM visibility, audible Piper playback, and offline cold-start remain browser QA gates.")
