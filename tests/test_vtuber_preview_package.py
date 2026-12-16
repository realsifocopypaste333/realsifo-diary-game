"""Integrity and offline-content checks for the real VRM preview package."""
from __future__ import annotations
import hashlib
import json
import struct
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "dist" / "IDOL-PINGUIN-OFFLINE"
ZIP = ROOT / "dist" / "IDOL-PINGUIN-OFFLINE.zip"
EXPECTED = {
    "Kael_Ronin.vrm": "2cda3f82a03c37ad88fb7055d04535eeb8c8ae05eee2eb5c6b8f7aaeabba4bb4",
    "Lyra_Archmage.vrm": "92b49c20f32da65e9cebdaf23259b9eb31288a0bc479d5f972959d155a303591",
    "Nova_Valkyrie.vrm": "ed3412de622de8c297e558117abadaf99d5e72c503976304b6cd17b67a3de791",
    "Shade_Demon.vrm": "4d79d570fa1757b9bb274e224c79778c445188c12988eeba775e09c27ad93cde",
}

def file_sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()

def read_vrm_metadata(path: Path) -> tuple[dict, int]:
    data = path.read_bytes()
    if data[:4] != b"glTF":
        raise AssertionError(f"{path.name} is not a VRM/GLB binary.")
    version, total = struct.unpack_from("<II", data, 4)
    if version != 2 or total != len(data):
        raise AssertionError(f"{path.name} has an invalid GLB container header.")
    off = 12
    while off < total:
        size, kind = struct.unpack_from("<II", data, off)
        off += 8
        chunk = data[off:off + size]
        off += size
        if kind == 0x4E4F534A:
            gltf = json.loads(chunk.decode("utf-8").rstrip("\x00 \t\r\n"))
            vrm = gltf["extensions"]["VRM"]
            morphs = sum(len(p.get("targets") or []) for m in gltf.get("meshes", []) for p in m.get("primitives", []))
            return vrm["meta"], morphs
    raise AssertionError(f"{path.name} has no GLB JSON chunk.")

class RealVrmPreviewPackageTests(unittest.TestCase):
    def test_entrypoint_and_runtime_bundle_are_local(self):
        self.assertTrue((OUT / "index.html").is_file())
        self.assertGreater((OUT / "assets" / "viewer.js").stat().st_size, 100_000)
        html = (OUT / "index.html").read_text(encoding="utf-8")
        css = (OUT / "style.css").read_text(encoding="utf-8")
        self.assertIn('./assets/viewer.js', html)
        self.assertNotIn('src="https://', html)
        self.assertNotIn('@import url("http', css)
        self.assertTrue((OUT / "THIRD_PARTY_NOTICES.md").is_file())

    def test_four_real_vrm_files_have_expected_hash_and_cc0_metadata(self):
        for filename, expected in EXPECTED.items():
            path = OUT / "models" / filename
            self.assertTrue(path.is_file(), filename)
            self.assertGreater(path.stat().st_size, 5_000_000, filename)
            self.assertEqual(file_sha(path), expected, filename)
            meta, morphs = read_vrm_metadata(path)
            self.assertEqual(meta.get("author"), "LBG Studios")
            self.assertEqual(meta.get("licenseName"), "CC0")
            self.assertEqual(meta.get("commercialUssageName"), "Allow")
            self.assertEqual(meta.get("allowedUserName"), "Everyone")
            self.assertGreaterEqual(morphs, 40, filename)


    def test_playable_opening_scene_is_bundled_from_the_canonical_english_script(self):
        scene_page = OUT / "scene-preview.html"
        scene_script = OUT / "scene-preview.js"
        scene_data = OUT / "scene-data.js"
        self.assertTrue(scene_page.is_file())
        self.assertTrue(scene_script.is_file())
        self.assertTrue(scene_data.is_file())
        html = scene_page.read_text(encoding="utf-8")
        self.assertIn('data-mode="scene"', html)
        self.assertIn('./scene-data.js', html)
        self.assertIn('./scene-preview.js', html)
        self.assertIn('TEMPORARY VRM STAND-IN', html)
        self.assertNotIn('src="https://', html)
        raw = scene_data.read_text(encoding="utf-8")
        self.assertTrue(raw.endswith(";\n"))
        prefix = "window.ZERO_TRACE_SCENE = "
        self.assertTrue(raw.startswith(prefix))
        payload = json.loads(raw[len(prefix):].strip().rstrip(";"))
        chapter = json.loads((ROOT / "story" / "zero-trace" / "chapter-01-the-impossible-upload.en.json").read_text(encoding="utf-8"))
        opening = chapter["scenes"][0]
        self.assertEqual(payload["scene_id"], opening["scene_id"])
        self.assertEqual(payload["lines"], opening["lines"])
        self.assertEqual(len(payload["lines"]), 9)

    def test_132_byte_godot_glb_stubs_are_not_included(self):
        for path in (OUT / "models").glob("*.glb"):
            self.assertGreater(path.stat().st_size, 1024 * 1024, path.name)
        self.assertEqual(len(list((OUT / "models").glob("*.vrm"))), 4)


    def test_four_models_have_file_safe_local_payloads(self):
        import base64
        keys = {
            "kael": "2cda3f82a03c37ad88fb7055d04535eeb8c8ae05eee2eb5c6b8f7aaeabba4bb4",
            "lyra": "92b49c20f32da65e9cebdaf23259b9eb31288a0bc479d5f972959d155a303591",
            "nova": "ed3412de622de8c297e558117abadaf99d5e72c503976304b6cd17b67a3de791",
            "shade": "4d79d570fa1757b9bb274e224c79778c445188c12988eeba775e09c27ad93cde",
        }
        for key, expected in keys.items():
            source = (OUT / "models-data" / (key + ".js")).read_text(encoding="ascii")
            marker = 'window.ZERO_TRACE_VRM_DATA[' + json.dumps(key) + '] = '
            self.assertIn(marker, source)
            encoded = source.split(marker, 1)[1].split(';', 1)[0]
            binary = base64.b64decode(json.loads(encoded))
            self.assertEqual(hashlib.sha256(binary).hexdigest(), expected)
            self.assertEqual(binary[:4], b"glTF")

    def test_zip_crc_manifest_and_required_licences(self):
        self.assertTrue(ZIP.is_file())
        with zipfile.ZipFile(ZIP) as archive:
            self.assertIsNone(archive.testzip())
            names = set(archive.namelist())
            self.assertIn("index.html", names)
            self.assertIn("assets/viewer.js", names)
            self.assertIn("ASSET-MANIFEST.json", names)
            self.assertIn("THIRD_PARTY_NOTICES.md", names)
            self.assertIn("licenses/THREE-LICENSE.txt", names)
            self.assertIn("licenses/THREE-VRM-LICENSE.txt", names)
            for name in EXPECTED:
                self.assertIn("models/" + name, names)
            manifest = json.loads(archive.read("ASSET-MANIFEST.json"))
            self.assertEqual(len(manifest["models"]), 4)
            self.assertFalse(manifest["requires_network_at_runtime"])
            self.assertFalse(manifest["requires_server"])

if __name__ == "__main__":
    unittest.main()
