"""Regression tests for fail-closed model, voice and asset approvals."""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKER = ROOT / "tools" / "check_rebuild_manifests.py"
MANIFESTS = ROOT / "rebuild" / "manifests"


class RebuildManifestGateTests(unittest.TestCase):
    def make_fixture(self, tmp: str) -> Path:
        root = Path(tmp)
        (root / "tools").mkdir()
        (root / "rebuild" / "manifests").mkdir(parents=True)
        shutil.copy2(CHECKER, root / "tools" / CHECKER.name)
        for path in MANIFESTS.glob("*.json"):
            shutil.copy2(path, root / "rebuild" / "manifests" / path.name)
        return root

    def run_checker(self, root: Path) -> subprocess.CompletedProcess[str]:
        return subprocess.run(
            [sys.executable, str(root / "tools" / CHECKER.name)],
            text=True,
            capture_output=True,
            check=False,
        )

    def read_json(self, root: Path, filename: str) -> dict:
        path = root / "rebuild" / "manifests" / filename
        return json.loads(path.read_text(encoding="utf-8"))

    def write_json(self, root: Path, filename: str, data: dict) -> None:
        path = root / "rebuild" / "manifests" / filename
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    def test_current_pending_candidates_pass(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = self.make_fixture(tmp)
            result = self.run_checker(root)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            self.assertIn("candidate", result.stdout.lower())

    def test_model_cannot_be_approved_without_source_permissions_and_hashes(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = self.make_fixture(tmp)
            data = self.read_json(root, "character-locks.json")
            data["characters"][0]["selection_status"] = "approved"
            data["status"] = "approved"
            self.write_json(root, "character-locks.json", data)
            result = self.run_checker(root)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("cannot be approved", result.stderr)

    def test_voice_cannot_be_approved_without_model_hash_and_voice_profile(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = self.make_fixture(tmp)
            data = self.read_json(root, "voice-cast.json")
            data["characters"][0]["status"] = "approved"
            data["status"] = "approved"
            self.write_json(root, "voice-cast.json", data)
            result = self.run_checker(root)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("voice approval lacks", result.stderr)

    def test_asset_candidate_cannot_be_approved_without_validated_file_hash(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = self.make_fixture(tmp)
            data = self.read_json(root, "asset-candidates.json")
            data["candidates"][0]["approval"] = "approved"
            data["candidates"][0]["acquisition"] = "downloaded"
            data["candidates"][0]["validation"] = "passed"
            self.write_json(root, "asset-candidates.json", data)
            result = self.run_checker(root)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("without passing validation and SHA-256", result.stderr)


if __name__ == "__main__":
    unittest.main()
