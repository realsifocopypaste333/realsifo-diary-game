from pathlib import Path
import unittest


class RebuildReleaseWorkflowSafetyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.workflow = Path(".github/workflows/anonymous-code-rebuild.yml").read_text(
            encoding="utf-8"
        )

    def test_release_workflow_never_force_moves_git_refs(self):
        force_push_lines = [
            line
            for line in self.workflow.splitlines()
            if line.lstrip().startswith("git push") and "--force" in line
        ]
        self.assertEqual(
            [],
            force_push_lines,
            "force-push is forbidden in the release workflow",
        )

    def test_release_workflow_never_clobbers_existing_assets(self):
        self.assertNotIn("--clobber", self.workflow)

    def test_preview_release_is_pinned_to_the_tested_commit(self):
        self.assertIn(
            'TAG="idol-penguin-offline-preview-${SHORT_SHA}"',
            self.workflow,
        )
        self.assertIn('gh release create "$TAG"', self.workflow)
        self.assertIn('--target "$GITHUB_SHA"', self.workflow)
        self.assertIn("refusing to overwrite its tag or assets", self.workflow)


if __name__ == "__main__":
    unittest.main()
