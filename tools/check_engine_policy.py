#!/usr/bin/env python3
"""Strict source gate for the canonical Babylon.js + VRM + local Piper game."""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ERRORS: list[str] = []


def fail(message: str) -> None:
    ERRORS.append(message)


def read(path: Path) -> str:
    if not path.is_file():
        fail(f"missing required file: {path.relative_to(ROOT)}")
        return ""
    return path.read_text(encoding="utf-8")


def main() -> int:
    html = read(ROOT / "game/index.html")
    runtime = read(ROOT / "game/game.js")
    package_text = read(ROOT / "package.json")
    build_script = read(ROOT / "tools/build_babylon_game.mjs")
    legacy_builder = read(ROOT / "tools/build_offline_game.py")
    server = read(ROOT / "server/game-server.mjs")
    rules = read(ROOT / "docs/ENGINE_AVATAR_TTS_RULES.md")

    # A single browser canvas and a local, Node-built Babylon runtime are mandatory.
    if '<canvas id="world"' not in html:
        fail("game/index.html must render the game to the #world canvas")
    if 'type="module"' not in html or "./assets/vendor/game-runtime.bundle.js" not in html:
        fail("index.html must load the local Node-built Babylon ES-module bundle")
    if "./assets/vendor/three.min.js" in html or "three.js" in html.lower():
        fail("Three.js must be removed from the browser entry point")

    # Reject Three.js identifiers/imports anywhere in the live runtime/build path.
    for label, content in (
        ("game/game.js", runtime),
        ("tools/build_babylon_game.mjs", build_script),
        ("tools/build_offline_game.py", legacy_builder),
    ):
        if re.search(r"\bTHREE\b|from\s*['\"]three['\"]|three\.min\.js|three\.js", content, re.I):
            fail(f"{label} still references Three.js")
    if re.search(r"makeHuman|makePenguin|MeshToonMaterial|SphereGeometry|ConeGeometry", runtime):
        fail("procedural primitive-mesh character placeholders must be removed from the game runtime")
    if "speechSynthesis" in runtime or "AudioContext" in runtime and "synthesizeDialogue" not in runtime:
        fail("browser speech synthesis / oscillator audio must not substitute for real Piper dialogue TTS")
    if "BABYLON.Engine" not in runtime or "BABYLON.Scene" not in runtime:
        fail("game/game.js must create a Babylon Engine and Scene")
    if not any(key in runtime for key in ("SceneLoader.ImportMeshAsync", "SceneLoader.LoadAssetContainerAsync", "SceneLoader.ImportMesh")):
        fail("Babylon runtime must import actual character assets through SceneLoader")
    if "VRMManager" not in runtime and "vrmManagers" not in runtime:
        fail("Babylon runtime must attach/use the VRM manager for model animation and expressions")

    try:
        package = json.loads(package_text)
    except json.JSONDecodeError as exc:
        fail(f"package.json is invalid: {exc}")
        package = {}
    dependencies = package.get("dependencies", {})
    dev_dependencies = package.get("devDependencies", {})
    for name in ("@babylonjs/core", "@babylonjs/loaders", "babylon-vrm-loader", "pipertts"):
        if name not in dependencies:
            fail(f"package.json dependency missing: {name}")
    if "esbuild" not in dev_dependencies:
        fail("package.json must include esbuild for an offline local runtime bundle")
    if "PiperNativeTTS" not in server or "synthesize" not in server:
        fail("Node server must use PiperNativeTTS to synthesize speech locally")
    if "three" in dependencies:
        fail("Three.js is forbidden in package.json")

    # Every named cast member must have a real, reviewed model and exact hash.
    locks_path = ROOT / "assets/CHARACTER_MODEL_LOCKS.json"
    try:
        locks = json.loads(read(locks_path))
    except json.JSONDecodeError as exc:
        fail(f"character model lock file is invalid: {exc}")
        locks = {}
    if locks.get("engine") != "Babylon.js":
        fail("CHARACTER_MODEL_LOCKS.json must lock the renderer to Babylon.js")
    characters = {c.get("character_id"): c for c in locks.get("characters", [])}
    for character_id in ("shila", "realsifo", "silvia", "handoko", "idol_penguin"):
        entry = characters.get(character_id)
        if not entry:
            fail(f"character lock missing: {character_id}")
            continue
        if entry.get("selection_status") != "approved":
            fail(f"{character_id} does not yet have an approved real VRM")
            continue
        model = entry.get("approved_model", {})
        rel = model.get("repository_path")
        digest = model.get("approved_sha256")
        if not rel:
            fail(f"{character_id} approved_model.repository_path is empty")
            continue
        model_path = (ROOT / rel).resolve()
        if ROOT not in model_path.parents or not model_path.is_file():
            fail(f"{character_id} real VRM file is missing or outside repository: {rel}")
            continue
        if model_path.suffix.lower() != ".vrm":
            fail(f"{character_id} model must be a .vrm file: {rel}")
        if not digest or not re.fullmatch(r"[0-9a-f]{64}", digest):
            fail(f"{character_id} approved model SHA-256 is missing/invalid")
        elif __import__("hashlib").sha256(model_path.read_bytes()).hexdigest() != digest:
            fail(f"{character_id} approved model SHA-256 does not match")

    # TTS must be local neural inference with actual model/config/card files.
    assignments_path = ROOT / "assets/VOICE_ASSIGNMENTS.json"
    try:
        assignments = json.loads(read(assignments_path))
    except json.JSONDecodeError as exc:
        fail(f"voice assignments are invalid JSON: {exc}")
        assignments = {}
    voice_map = assignments.get("voices", {})
    for speaker in ("narrator", "shila", "realsifo", "silvia", "handoko", "idol_penguin"):
        voice = voice_map.get(speaker)
        if not isinstance(voice, dict):
            fail(f"local neural voice mapping missing: {speaker}")
            continue
        for key in ("model_path", "config_path", "model_card_path"):
            rel = voice.get(key)
            if not rel or not (ROOT / rel).is_file():
                fail(f"{speaker} voice {key} file is missing: {rel}")
        if not isinstance(voice.get("speaker_id"), int):
            fail(f"{speaker} must have an explicitly reviewed integer speaker_id")
    if not re.search(r"\.onnx$", " ".join(str(p) for p in (ROOT / "assets/voices").rglob("*.onnx"))):
        fail("no local Piper ONNX voice weights found under assets/voices/")
    if not (ROOT / "assets/voices").exists():
        fail("assets/voices/ is missing; offline TTS models have not been installed")

    if "Babylon.js" not in rules or "Piper" not in rules:
        fail("mandatory engine/TTS policy document is incomplete")

    if ERRORS:
        print("BLOCKED: canonical master game does not yet meet the Babylon.js + real VRM + offline Piper TTS policy.")
        for item in ERRORS:
            print(f" - {item}")
        return 1

    print("PASS: Babylon.js is the sole game renderer.")
    print("PASS: local VRM files, hashes, and all five canonical character locks are approved.")
    print("PASS: local Piper ONNX voices, configs, model cards, and cast voice mappings are present.")
    print("PASS: Node.js runtime and local offline bundle/service entry points are wired.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
