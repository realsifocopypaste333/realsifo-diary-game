"""Regression tests for the ZERO TRACE real-3D VTuber preview surface."""
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]
README = ROOT / "README.md"
PREVIEW = ROOT / "docs" / "REAL_3D_VTUBER_PREVIEW.md"


class RealVtuberPreviewTests(unittest.TestCase):
    def test_project_showcase_points_to_real_interactive_model_sources(self):
        readme = README.read_text(encoding="utf-8")
        preview = PREVIEW.read_text(encoding="utf-8")
        for source in (
            "sdesharches.itch.io/cyber-fantasy-avatar-pack-1",
            "broadside2037.com/vrchat-avatars/anime-blue-hair-massi-1589",
            "broadside2037.com/free-vrchat-avatars/anime-cap-kedar-6332",
            "vinish.dev/free-3d-models/penguins",
        ):
            self.assertIn(source, readme)
            self.assertIn(source, preview)

    def test_legacy_procedural_prototype_is_not_the_current_showcase(self):
        readme = README.read_text(encoding="utf-8")
        self.assertIn("previous procedural-primitive browser prototype is **not** the current product preview", readme)
        self.assertNotIn("releases/download/idol-penguin-offline-preview-v1/IDOL-PINGUIN-OFFLINE.zip", readme)

    def test_candidate_models_are_never_promoted_without_acquisition_and_review(self):
        preview = PREVIEW.read_text(encoding="utf-8").lower()
        for required in (
            "candidate, not yet approved or integrated",
            "not approved or integrated",
            "source and approved sha-256",
            "cross-scene review",
            "no model is marked approved",
            "interactive 3d",
        ):
            self.assertIn(required, preview)

    def test_penguin_credit_is_preserved(self):
        preview = PREVIEW.read_text(encoding="utf-8")
        self.assertIn("CC BY 4.0", preview)
        self.assertIn("King Penguin” by vinish.dev", preview)
        self.assertIn("modifications", preview)


if __name__ == "__main__":
    unittest.main()
