#!/usr/bin/env python3
"""Fail-closed validation for the total-rebuild model and voice approval manifests."""
from __future__ import annotations
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MODEL_FILE = ROOT / "rebuild" / "manifests" / "character-locks.json"
VOICE_FILE = ROOT / "rebuild" / "manifests" / "voice-cast.json"
CANDIDATES_FILE = ROOT / "rebuild" / "manifests" / "asset-candidates.json"
EXPECTED = {"shila", "realsifo", "silvia", "handoko", "idol_penguin"}
SHA256 = re.compile(r"^[a-f0-9]{64}$")

def fail(message: str) -> None:
    raise SystemExit(f"FAIL: {message}")

def load(path: Path) -> dict:
    if not path.is_file():
        fail(f"missing manifest: {path.relative_to(ROOT)}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        fail(f"invalid JSON in {path.name}: {exc}")

models = load(MODEL_FILE)
voices = load(VOICE_FILE)
candidates = load(CANDIDATES_FILE)
characters = models.get("characters")
if not isinstance(characters, list):
    fail("character-lock manifest must contain a characters array")
ids = {item.get("character_id") for item in characters}
if ids != EXPECTED or len(characters) != len(EXPECTED):
    fail(f"expected exactly canonical model IDs {sorted(EXPECTED)}; found {sorted(str(x) for x in ids)}")

for item in characters:
    cid = item["character_id"]
    if item.get("selection_status") == "approved":
        source = item.get("source") or {}
        asset = item.get("approved_model") or {}
        validation = item.get("validation") or {}
        for field in ("model_name", "source_url", "creator", "source_filename", "license", "license_url", "redistribution_permission", "modification_permission"):
            if not source.get(field):
                fail(f"{cid} cannot be approved without source.{field}")
        if not SHA256.fullmatch(str(source.get("source_sha256", ""))):
            fail(f"{cid} has no valid source SHA-256")
        if not asset.get("repository_path") or not SHA256.fullmatch(str(asset.get("approved_sha256", ""))):
            fail(f"{cid} has no approved model path/hash")
        for gate in ("import", "rig", "materials", "textures", "expressions", "animations", "cross_scene_review", "license_review"):
            if validation.get(gate) != "passed":
                fail(f"{cid} approval blocked: validation.{gate} is not passed")
        if not validation.get("reviewer") or not validation.get("approved_at"):
            fail(f"{cid} approval lacks named reviewer or date")

voice_characters = voices.get("characters")
if not isinstance(voice_characters, list):
    fail("voice-cast manifest must contain a characters array")
voice_ids = {item.get("character_id") for item in voice_characters}
if voice_ids != {"shila", "realsifo", "silvia", "handoko"}:
    fail("voice manifest must contain exactly the four speaking principal IDs")
for item in voice_characters:
    if item.get("status") == "approved":
        for field in ("provider", "model_id", "model_revision", "model_sha256", "speaker_id", "voice_profile_id", "license", "model_card", "reviewer", "approved_at"):
            if not item.get(field):
                fail(f"{item['character_id']} voice approval lacks {field}")
        if not SHA256.fullmatch(str(item.get("model_sha256", ""))):
            fail(f"{item['character_id']} has an invalid voice model SHA-256")

candidate_items = candidates.get("candidates")
if not isinstance(candidate_items, list) or len(candidate_items) < 3:
    fail("asset candidate manifest must list the four-model pack, penguin mascot and TTS candidate")
candidate_ids = {item.get("id") for item in candidate_items}
required_candidates = {"lbg-cyber-fantasy-pack-1", "vinish-king-penguin-glb", "kokoro-litert-82m"}
if not required_candidates.issubset(candidate_ids):
    fail("source audit candidates are missing a required 3D model, penguin or TTS record")
for item in candidate_items:
    if item.get("approval") == "approved":
        if item.get("acquisition") not in {"downloaded", "imported", "validated"}:
            fail(f"{item.get('id')} cannot be approved before acquisition and validation")
        if item.get("validation") != "passed" or not SHA256.fullmatch(str(item.get("sha256", ""))):
            fail(f"{item.get('id')} cannot be approved without passing validation and SHA-256")
    elif item.get("approval") != "pending":
        fail(f"{item.get('id')} must remain pending until all evidence is recorded")

if models.get("status") == "approved" and any(x.get("selection_status") != "approved" for x in characters):
    fail("top-level character model status cannot be approved while any canonical character is pending")
if voices.get("status") == "approved" and any(x.get("status") != "approved" for x in voice_characters):
    fail("top-level voice status cannot be approved while any speaking character is pending")

print("PASS: canonical cast IDs are complete and unique.")
print("PASS: every approved character model must carry source/model hashes, explicit permissions and all validation gates.")
print("PASS: all four speaking characters have separate fail-closed voice profiles.")
print("PASS: four-avatar VRM, separate penguin and Kokoro TTS candidates are documented but not promoted without acquisition, SHA-256 and validation.")
print(f"STATUS: models={models.get('status')}; voices={voices.get('status')}. Pending is expected until real assets and auditions pass.")
