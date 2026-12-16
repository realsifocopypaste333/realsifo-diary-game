"""Regression tests for the playable Preview 02 scene in the main game."""
from __future__ import annotations
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GAME_HTML = ROOT / "game" / "index.html"
GAME_JS = ROOT / "game" / "game.js"
SCENE_DATA = ROOT / "game" / "scene-01-data.js"
STORY = ROOT / "story" / "zero-trace" / "chapter-01-the-impossible-upload.en.json"

class MainGameScenePreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.html = GAME_HTML.read_text(encoding="utf-8")
        cls.js = GAME_JS.read_text(encoding="utf-8")
        raw = SCENE_DATA.read_text(encoding="utf-8")
        prefix = "window.IDOL_SCENE_PREVIEW = "
        if not raw.startswith(prefix):
            raise AssertionError("scene data file is missing its global payload")
        cls.payload = json.loads(raw[len(prefix):].strip().rstrip(";"))
        cls.story = json.loads(STORY.read_text(encoding="utf-8"))

    def test_scene_is_launched_from_the_real_game_start_screen(self):
        self.assertIn('id="scene-preview-btn"', self.html)
        self.assertIn("PREVIEW 02 · PLAY SCENE 01", self.html)
        self.assertIn('src="./scene-01-data.js"', self.html)
        self.assertLess(self.html.index("./scene-01-data.js"), self.html.index("./game.js"))
        self.assertIn("startScenePreview", self.js)
        self.assertIn("function finishScenePreview()", self.js)

    def test_scene_payload_matches_canonical_chapter_script(self):
        opening = self.story["scenes"][0]
        self.assertEqual(self.payload["scene_id"], opening["scene_id"])
        self.assertEqual(self.payload["chapter_id"], self.story["chapter_id"])
        self.assertEqual(self.payload["lines"], opening["lines"])
        self.assertEqual(len(self.payload["lines"]), 9)
        self.assertEqual(self.payload["time"], "00:13")

    def test_timestamp_evidence_must_be_recorded_before_progression(self):
        self.assertIn('id="preview-evidence-panel"', self.html)
        self.assertIn('id="preview-record-times-btn"', self.html)
        self.assertIn("state.previewOnly&&state.line===5&&!state.previewEvidenceInspected", self.js)
        self.assertIn('$("next-btn").disabled=evidenceBlocked', self.js)
        self.assertIn('$("next-mini").disabled=evidenceBlocked', self.js)
        self.assertIn("state.previewEvidenceInspected=true", self.js)
        self.assertIn("00:20", self.html)
        self.assertIn("00:13", self.html)

    def test_preview_mode_does_not_reorder_original_24_chapter_campaign(self):
        chapter_blocks = re.findall(r'\{\s*title:"[^"]+",\s*location:', self.js)
        self.assertEqual(len(chapter_blocks), 24)
        self.assertIn("state.previewOnly", self.js)
        self.assertIn("previewChapter", self.js)
        self.assertRegex(self.js, r"function currentChapter\\(\\)\\s*\\{[^}]*state\\.previewOnly")
        self.assertRegex(self.js, r"function saveProgressQuietly\\(\\)\\s*\\{\\s*if\\(!state\\.started\\|\\|state\\.previewOnly\\)return;")

    def test_scene_uses_existing_local_offline_3d_game_renderer(self):
        self.assertIn('set:"homeStudio"', self.js)
        self.assertIn('name==="homeStudio"', self.js)
        self.assertIn('src="./assets/vendor/three.min.js"', self.html)
        self.assertNotRegex(self.html, r'<script[^>]+src="https?://')
        self.assertNotIn("fetch(", self.js)

if __name__ == "__main__":
    unittest.main()
