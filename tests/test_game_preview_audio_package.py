"""Strict completeness tests for the offline Preview 02 audio payload."""
from __future__ import annotations
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / "game" / "assets" / "audio"

def js_payload(path: Path, prefix: str) -> dict:
    raw = path.read_text(encoding="utf-8")
    if not raw.startswith(prefix):
        raise AssertionError(f"Missing JS payload prefix in {path}")
    return json.loads(raw[len(prefix):].strip().rstrip(";"))

class GamePreviewAudioPackageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.voices = js_payload(AUDIO / "voice-index.js", "window.IDOL_VOICE_INDEX = ")
        cls.sfx = js_payload(AUDIO / "asset-index.js", "window.IDOL_ASSET_INDEX = ")
        cls.manifest = json.loads((AUDIO / "AUDIO-ASSET-MANIFEST.json").read_text(encoding="utf-8"))

    def test_every_preview_dialogue_line_has_one_verified_local_ogg_voice(self):
        self.assertEqual(len(self.voices["lines"]), 9)
        self.assertEqual(self.manifest["voice_line_count"], 9)
        for line_id, record in self.voices["lines"].items():
            clip = ROOT / "game" / record["file"]
            self.assertTrue(clip.is_file(), line_id)
            data = clip.read_bytes()
            self.assertTrue(data.startswith(b"OggS"), line_id)
            self.assertGreater(len(data), 128, line_id)
            self.assertEqual(hashlib.sha256(data).hexdigest(), record["sha256"], line_id)
            self.assertGreater(record["duration_ms"], 200, line_id)
            self.assertTrue(record["mouth"], line_id)

    def test_all_151_cc0_sound_effects_are_packaged_and_indexed(self):
        self.assertEqual(len(self.sfx["audioFiles"]), 151)
        self.assertEqual(self.manifest["cc0_sfx_count"], 151)
        for relative in self.sfx["audioFiles"]:
            clip = AUDIO / "sfx" / relative
            self.assertTrue(clip.is_file(), relative)
            self.assertTrue(clip.read_bytes().startswith(b"OggS"), relative)

    def test_no_onnx_voice_model_or_tts_engine_is_shipped_to_the_browser(self):
        self.assertFalse(self.manifest["piper_runtime_or_onnx_shipped"])
        self.assertFalse(list(AUDIO.rglob("*.onnx")))
        self.assertTrue((AUDIO / "source-notices/VOICE-SOURCE-NOTICES.md").is_file())
        self.assertTrue((AUDIO / "source-notices/cc0-sfx/LICENSE_AND_CREDITS.md").is_file())

    def test_voice_cast_is_explicitly_a_temporary_preview_mapping(self):
        self.assertIn("pending", self.voices["cast_approval"])
        self.assertEqual(self.voices["lines"]["zt_ch01_sc01_l001"]["speaker"], "shila")
        self.assertEqual(self.voices["lines"]["zt_ch01_sc01_l002"]["speaker"], "narrator")

if __name__ == "__main__":
    unittest.main()
