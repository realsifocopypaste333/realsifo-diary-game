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
        self.assertIn("PREVIEW 02 · PLAY FULL CHAPTER 01", self.html)
        self.assertIn('src="./scene-01-data.js"', self.html)
        self.assertLess(self.html.index("./scene-01-data.js"), self.html.index("./game.js"))
        self.assertIn("startScenePreview", self.js)
        self.assertIn("CHAPTER 01 · COMPLETE", self.js)
        self.assertIn("previewChapter.commonLines", self.js)
        self.assertIn("previewChapter.branches.find", self.js)
        self.assertIn('segment.scene.scene_id==="zt_ch01_sc01_studio"?["shila"]:c.cast', self.js)
        self.assertIn("previewChapter.activeSceneId=null", self.js)
        self.assertIn('$("auto-btn").classList.remove("hidden")', self.js)
        self.assertIn('$("skip-btn").classList.remove("hidden")', self.js)
        self.assertIn('$("backlog-btn").classList.remove("hidden")', self.js)
        self.assertIn('if(evidenceBlocked){state.auto=false;state.skip=false;', self.js)
        self.assertIn("function finishScenePreview()", self.js)

    def test_scene_payload_matches_the_complete_canonical_chapter_script(self):
        self.assertEqual(self.payload["chapter_id"], self.story["chapter_id"])
        self.assertEqual(self.payload["chapter_title"], self.story["title"])
        self.assertEqual(len(self.payload["scenes"]), len(self.story["scenes"]))
        for actual, expected in zip(self.payload["scenes"], self.story["scenes"]):
            self.assertEqual(actual["scene_id"], expected["scene_id"])
            self.assertEqual(actual["lines"], expected["lines"])
        self.assertEqual(self.payload["scenes"][0]["time"], "00:13")
        self.assertEqual(self.payload["choice"], self.story["scenes"][1]["choice"])
        common = sum(len(scene["lines"]) for scene in self.story["scenes"][:2])
        self.assertEqual(common, 17)
        self.assertEqual([len(scene["lines"]) for scene in self.story["scenes"][2:]], [7, 6])
        self.assertEqual(self.payload["cast"], ["shila", "realsifo", "silvia", "handoko"])
        self.assertEqual(len(self.payload["scenes"][0]["lines"]) + len(self.payload["scenes"][1]["lines"]), 17)
        self.assertEqual(len(self.payload["scenes"][2]["lines"]), 7)
        self.assertEqual(len(self.payload["scenes"][3]["lines"]), 6)
        self.assertEqual(len(self.payload["choice"]["options"]), 2)

    def test_preview_progress_reserves_the_longest_branch_until_choice(self):
        self.assertIn("const maxLines=commonLines.length+Math.max(...branches.map(branch=>branch.lines.length));", self.js)
        self.assertIn("maxLines,totalLines:maxLines", self.js)
        self.assertIn("const displayedTotal=preview?(c.totalLines||c.lines.length):c.lines.length;", self.js)
        self.assertIn('String(displayedTotal).padStart(2,"0")', self.js)
        self.assertIn("((state.line+1)/displayedTotal*100)", self.js)
        self.assertIn("previewChapter.totalLines=previewChapter.maxLines;", self.js)
        self.assertIn("previewChapter.totalLines=previewChapter.lines.length", self.js)

    def test_scene_specific_music_and_sound_effect_cues_are_used_offline(self):
        cues = {scene["music_cue"] for scene in self.payload["scenes"]}
        self.assertEqual(cues, {
            "zt_mystery_pulse_intro",
            "zt_mystery_pulse_low",
            "zt_mystery_resolve_note",
        })
        self.assertIn("function setMusicCue(cue)", self.js)
        self.assertIn("musicArrangements[activeMusicCue]", self.js)
        self.assertIn("function playSceneCues(cues,sceneId)", self.js)
        self.assertIn("setMusicCue(segment.scene.music_cue)", self.js)
        self.assertIn("playSceneCues(segment.scene.sfx_cues,segment.scene.scene_id)", self.js)
        self.assertIn("assets/audio/sfx/", self.js)
        self.assertNotIn("fetch(", self.js)

    def test_timestamp_evidence_must_be_recorded_before_progression(self):
        self.assertIn('id="preview-evidence-panel"', self.html)
        self.assertIn('id="preview-record-times-btn"', self.html)
        self.assertIn('id="preview-exit-btn"', self.html)
        self.assertIn("state.previewOnly&&state.line===5&&!state.previewEvidenceInspected", self.js)
        self.assertIn('$("next-btn").disabled=evidenceBlocked', self.js)
        self.assertIn('$("next-mini").disabled=evidenceBlocked', self.js)
        self.assertIn("state.previewEvidenceInspected=true", self.js)
        self.assertIn("00:20", self.html)
        self.assertIn("00:13", self.html)

    def test_preview_mode_does_not_reorder_original_24_chapter_campaign(self):
        chapter_blocks = re.findall(r'\{\s*title:"[^"]+",\s*location:', self.js)
        self.assertEqual(len(chapter_blocks), 24)
        self.assertIn("realsifo-voice-model", self.html)
        self.assertIn("realsifo-voice-speaker", self.html)
        self.assertIn("state.previewOnly", self.js)
        self.assertIn("previewChapter", self.js)
        self.assertIn("if(!state.started||state.previewOnly)return;", self.js)

    def test_offline_launcher_uses_an_available_loopback_port(self):
        launcher = (ROOT / "game" / "run-game.sh").read_text(encoding="utf-8")
        server = (ROOT / "game" / "serve_local.py").read_text(encoding="utf-8")
        self.assertIn('--port 0', launcher)
        self.assertIn('parser.add_argument("--host", default="127.0.0.1")', server)
        self.assertIn('LOCAL_SERVER_URL=', server)
        self.assertIn('server.server_address[1]', server)

    def test_scene_uses_existing_local_offline_3d_game_renderer(self):
        self.assertEqual(self.payload["set"], "homeStudio")
        self.assertIn('homeStudio:0x4a3d3c', self.js)
        self.assertIn('homeStudio:0x273b55', self.js)
        self.assertIn('name==="homeStudio"', self.js)
        self.assertIn('src="./assets/vendor/three.min.js"', self.html)
        self.assertNotRegex(self.html, r'<script[^>]+src="https?://')
        self.assertNotIn("fetch(", self.js)

if __name__ == "__main__":
    unittest.main()
