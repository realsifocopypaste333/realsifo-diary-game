"""Regression tests for the first original Zero Trace production-script chapter."""
from __future__ import annotations
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "story" / "zero-trace" / "chapter-01-the-impossible-upload.en.json"
ID = re.compile(r"^[a-z][a-z0-9_]*$")

class ChapterOneScriptTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = json.loads(SCRIPT.read_text(encoding="utf-8"))

    def test_is_original_english_production_script_not_blueprint(self):
        self.assertEqual(self.data["chapter_id"], "zt_ch01_impossible_upload")
        self.assertEqual(self.data["language"], "en")
        self.assertEqual(self.data["status"], "production_script_draft")
        self.assertTrue(self.data["production_notes"]["dialogue_is_data"])
        self.assertEqual(self.data["production_notes"]["voice_manifest_status"], "pending")

    def test_scene_and_line_ids_are_unique_and_stable_format(self):
        scene_ids = [s["scene_id"] for s in self.data["scenes"]]
        line_ids = [line["line_id"] for s in self.data["scenes"] for line in s["lines"]]
        self.assertEqual(len(scene_ids), len(set(scene_ids)))
        self.assertEqual(len(line_ids), len(set(line_ids)))
        for value in scene_ids + line_ids:
            self.assertRegex(value, ID)

    def test_all_player_facing_lines_and_choices_are_english(self):
        for scene in self.data["scenes"]:
            for line in scene["lines"]:
                self.assertTrue(line["text"].strip())
                self.assertRegex(line["text"], r"^[A-Z0-9]")
            if "choice" in scene:
                self.assertTrue(scene["choice"]["prompt"].strip())
                for option in scene["choice"]["options"]:
                    self.assertTrue(option["text"].strip())

    def test_choice_targets_exist_and_every_scene_is_reachable(self):
        scenes = {scene["scene_id"]: scene for scene in self.data["scenes"]}
        self.assertEqual(len(scenes), len(self.data["scenes"]))
        start = self.data["scenes"][0]["scene_id"]
        reachable = set()
        stack = [start]
        while stack:
            current = stack.pop()
            if current in reachable:
                continue
            reachable.add(current)
            scene = scenes[current]
            targets = []
            if scene.get("exit"):
                targets.append(scene["exit"])
            if scene.get("choice"):
                targets.extend(option["target"] for option in scene["choice"]["options"])
            for target in targets:
                self.assertIn(target, scenes, f"unknown target {target}")
                stack.append(target)
        self.assertEqual(reachable, set(scenes))

    def test_choice_ids_and_flags_are_valid(self):
        choices = [s["choice"] for s in self.data["scenes"] if "choice" in s]
        self.assertGreaterEqual(len(choices), 1)
        for choice in choices:
            self.assertRegex(choice["choice_id"], ID)
            self.assertGreaterEqual(len(choice["options"]), 2)
            option_ids = [o["option_id"] for o in choice["options"]]
            self.assertEqual(len(option_ids), len(set(option_ids)))
            for option in choice["options"]:
                self.assertIsInstance(option.get("flags"), dict)
                self.assertTrue(all(isinstance(v, int) for v in option["flags"].values()))

    def test_technical_claims_preserve_uncertainty_and_privacy(self):
        continuity = self.data["continuity"]
        self.assertIn("not proof", continuity["technical_boundary"])
        all_text = " ".join(line["text"] for scene in self.data["scenes"] for line in scene["lines"]).lower()
        self.assertIn("do not forward", all_text)
        self.assertIn("no guessing passwords", all_text)
        self.assertIn("service owner", all_text)

    def test_all_scenes_have_cinematic_and_audio_cue_slots(self):
        for scene in self.data["scenes"]:
            self.assertTrue(scene["camera_beats"])
            self.assertTrue(scene["lighting"])
            self.assertTrue(scene["music_cue"])
            self.assertIsInstance(scene["sfx_cues"], list)

if __name__ == "__main__":
    unittest.main()
