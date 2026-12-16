"""Regression tests for upstream NPM license-notice packaging."""
from __future__ import annotations
import importlib.util
import json
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "build_game_preview_tts", ROOT / "tools" / "build_game_preview_tts.py"
)
MODULE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(MODULE)


class PackageLicenseFallbackTests(unittest.TestCase):
    def test_mit_package_without_license_file_gets_complete_notice(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = root / "node_modules" / "onnxruntime-web"
            output = root / "notices"
            package.mkdir(parents=True)
            (package / "package.json").write_text(
                json.dumps({"name": "onnxruntime-web", "version": "1.31.1", "license": "MIT"}),
                encoding="utf-8",
            )
            notice = MODULE.ensure_package_license(package, output, "Microsoft Corporation")
            text = notice.read_text(encoding="utf-8")
            self.assertEqual(notice.name, "LICENSE-MIT.txt")
            self.assertIn("Copyright (c) Microsoft Corporation", text)
            self.assertIn("Permission is hereby granted", text)
            self.assertIn("THE SOFTWARE IS PROVIDED", text)

    def test_existing_upstream_license_is_preserved_verbatim(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = root / "package"
            output = root / "notices"
            package.mkdir()
            (package / "LICENSE").write_text("upstream license bytes\n", encoding="utf-8")
            (package / "package.json").write_text(json.dumps({"license": "MIT"}), encoding="utf-8")
            notice = MODULE.ensure_package_license(package, output, "Microsoft Corporation")
            self.assertEqual(notice.read_text(encoding="utf-8"), "upstream license bytes\n")

    def test_piper_wasm_notice_uses_its_declared_upstream_author(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            package = root / "node_modules" / "piper-wasm"
            output = root / "notices"
            package.mkdir(parents=True)
            (package / "package.json").write_text(
                json.dumps({"name": "@diffusionstudio/piper-wasm", "version": "1.0.0",
                            "author": "Konstantin Paulus", "license": "MIT"}),
                encoding="utf-8",
            )
            notice = MODULE.ensure_package_license(package, output, "Konstantin Paulus")
            text = notice.read_text(encoding="utf-8")
            self.assertIn("Copyright (c) Konstantin Paulus", text)
            self.assertIn("Permission is hereby granted", text)

    def test_unknown_or_non_mit_metadata_fails_closed(self):
        for metadata in ({}, {"license": "Apache-2.0"}, {"license": "SEE LICENSE IN NOTICE"}):
            with self.subTest(metadata=metadata), tempfile.TemporaryDirectory() as temp:
                root = Path(temp)
                package = root / "package"
                package.mkdir()
                (package / "package.json").write_text(json.dumps(metadata), encoding="utf-8")
                with self.assertRaises(RuntimeError):
                    MODULE.ensure_package_license(package, root / "notices", "Unknown")


if __name__ == "__main__":
    unittest.main()
