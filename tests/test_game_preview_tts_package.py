"""Runtime guarantees for the live, fully offline Piper TTS preview."""
from __future__ import annotations
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TTS = ROOT / "game" / "assets" / "tts"
AUDIO = ROOT / "game" / "assets" / "audio"

def js_json(path: Path, prefix: str) -> dict:
    raw = path.read_text(encoding="utf-8")
    if not raw.startswith(prefix):
        raise AssertionError(f"Missing JS catalog prefix: {path}")
    return json.loads(raw[len(prefix):].strip().rstrip(";"))

class LivePiperPreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalog = js_json(TTS / "voice-catalog.js", "window.IDOL_PIPER_CATALOG = ")
        cls.tts_manifest = json.loads((TTS / "TTS-ASSET-MANIFEST.json").read_text(encoding="utf-8"))
        cls.sfx_manifest = json.loads((AUDIO / "SFX-ASSET-MANIFEST.json").read_text(encoding="utf-8"))
        cls.game_js = (ROOT / "game" / "game.js").read_text(encoding="utf-8")
        cls.runtime_js = (TTS / "piper-runtime.js").read_text(encoding="utf-8")
        cls.html = (ROOT / "game" / "index.html").read_text(encoding="utf-8")
        cls.server = (ROOT / "game" / "serve_local.py").read_text(encoding="utf-8")

    def test_voice_models_are_real_english_onnx_and_hash_verified(self):
        self.assertGreaterEqual(len(self.catalog["models"]), 1)
        for model in self.catalog["models"]:
            onnx = TTS / model["model"]
            config = TTS / model["config"]
            self.assertTrue(onnx.is_file(), model["id"])
            self.assertTrue(config.is_file(), model["id"])
            self.assertGreater(onnx.stat().st_size, 10_000_000, model["id"])
            self.assertEqual(hashlib.sha256(onnx.read_bytes()).hexdigest(), model["model_sha256"])
            self.assertEqual(hashlib.sha256(config.read_bytes()).hexdigest(), model["config_sha256"])
            self.assertGreaterEqual(model["speaker_count"], 1)

    def test_piper_phonemizer_and_onnx_runtime_are_bundled_locally(self):
        required = [
            TTS / "piper-runtime.js",
            TTS / "vendor/phonemize/piper_phonemize.js",
            TTS / "vendor/phonemize/piper_phonemize.wasm",
            TTS / "vendor/phonemize/piper_phonemize.data",
            TTS / "vendor/ort/ort.wasm.min.js",
            TTS / "vendor/ort/ort-wasm-simd-threaded.wasm",
            TTS / "vendor/ort/ort-wasm-simd-threaded.mjs",
        ]
        for path in required:
            self.assertTrue(path.is_file(), str(path))
            self.assertGreater(path.stat().st_size, 1000, str(path))

    def test_onnx_runtime_uses_absolute_non_jsep_wasm_and_module_urls(self):
        self.assertIn("ort.env.wasm.wasmPaths = {", self.runtime_js)
        self.assertIn('new URL(ORT_BASE + "ort-wasm-simd-threaded.wasm", document.baseURI).href', self.runtime_js)
        self.assertIn('new URL(ORT_BASE + "ort-wasm-simd-threaded.mjs", document.baseURI).href', self.runtime_js)
        self.assertIn("wasm: ORT_WASM_URL", self.runtime_js)
        self.assertIn("mjs: ORT_MJS_URL", self.runtime_js)
        self.assertNotIn('wasm: ORT_BASE +', self.runtime_js)
        self.assertNotIn('mjs: ORT_BASE +', self.runtime_js)
        self.assertNotIn("ort-wasm-simd-threaded.jsep", self.runtime_js)

    def test_piper_phonemizer_uses_supported_json_input_cli_and_returns_phoneme_ids(self):
        self.assertIn('"--language", language', self.runtime_js)
        self.assertIn('"--input", JSON.stringify([{ text: String(text).trim() }])', self.runtime_js)
        self.assertIn('"--espeak_data", "/espeak-ng-data"', self.runtime_js)
        self.assertIn("record.phoneme_ids", self.runtime_js)
        self.assertNotIn("stdin: () =>", self.runtime_js)
        self.assertNotIn('"--json_input"', self.runtime_js)

    def test_runtime_synthesizes_text_and_does_not_bundle_prerecorded_dialogue(self):
        self.assertTrue(self.catalog["runtime_synthesis"])
        self.assertFalse(self.catalog["pre_recorded_dialogue_audio"])
        self.assertFalse(self.tts_manifest["pre_recorded_dialogue_voice_files"])
        self.assertFalse(self.tts_manifest["network_access_required_at_runtime"])
        self.assertFalse((AUDIO / "voice").exists())
        self.assertFalse(list(TTS.rglob("*.wav")))
        self.assertFalse(list(TTS.rglob("*.ogg")))
        self.assertIn("engine.synthesize(line[1]", self.game_js)
        self.assertIn("IDOL_PIPER.createEngine", self.game_js)
        self.assertNotIn("IDOL_VOICE_INDEX", self.game_js)

    def test_each_character_has_live_voice_model_and_speaker_controls(self):
        characters = ["shila", "realsifo", "silvia", "handoko", "narrator"]
        for character in characters:
            self.assertIn(character + "-voice-model", self.html)
            self.assertIn(character + "-voice-speaker", self.html)
        for control in ["voice-speed", "voice-replay-btn", "voice-stop-btn"]:
            self.assertIn(control, self.html)
        self.assertIn("for(const character of [\"shila\",\"realsifo\",\"silvia\",\"handoko\",\"narrator\"])", self.game_js)
        self.assertIn("makeMouthEnvelope(samples,sampleRate)", self.game_js)

    def test_ui_refresh_does_not_resynthesize_the_same_dialogue_line(self):
        self.assertIn("let lastVoiceRequestKey = null;", self.game_js)
        self.assertIn("async function playDialogueVoice(line,force=false)", self.game_js)
        self.assertIn("if(!force&&lastVoiceRequestKey===requestKey)return;", self.game_js)
        self.assertIn('playDialogueVoice(currentDialogueLine(),true)', self.game_js)
        self.assertIn('playDialogueVoice(line);', self.game_js)

    def test_lipsync_tracks_the_active_speaker_for_every_character(self):
        self.assertIn("activeVoiceEntry&&activeVoiceEntry.speaker===id&&voiceSource&&audioContext", self.game_js)
        self.assertNotIn('id==="shila"&&activeVoiceEntry', self.game_js)

    def test_default_cast_voices_use_five_distinct_local_speakers(self):
        speakers = self.catalog["default_speakers"]
        self.assertEqual(set(speakers), {"shila", "realsifo", "silvia", "handoko", "narrator"})
        self.assertEqual(len(set(speakers.values())), 5)
        primary = next(model for model in self.catalog["models"] if model["id"] == self.catalog["default_model"])
        available = {speaker["id"] for speaker in primary["speakers"]}
        self.assertTrue(set(speakers.values()).issubset(available))

    def test_browser_assets_load_in_order_without_recorded_voice_index(self):
        tags = [
            'src="./assets/tts/vendor/ort/ort.wasm.min.js"',
            'src="./assets/tts/vendor/phonemize/piper_phonemize.js"',
            'src="./assets/tts/piper-runtime.js"',
            'src="./assets/tts/voice-catalog.js"',
            'src="./game.js"',
        ]
        positions = [self.html.index(tag) for tag in tags]
        self.assertEqual(positions, sorted(positions))
        self.assertNotIn("voice-index.js", self.html)
        self.assertNotIn("speechSynthesis", self.game_js)
        self.assertIn("engine.synthesize(line[1]", self.game_js)

    def test_full_cc0_sound_effect_library_and_original_licence_notices(self):
        self.assertEqual(self.sfx_manifest["count"], 151)
        self.assertEqual(self.sfx_manifest["license"], "CC0 1.0 Universal")
        self.assertTrue(list((AUDIO / "source-notices/cc0-sfx").rglob("LICENSE_AND_CREDITS.md")))
        self.assertTrue(list((AUDIO / "source-notices/cc0-sfx").rglob("UPSTREAM_LICENSE.txt")))

    def test_offline_launcher_is_loopback_only(self):
        server = (ROOT / "game" / "serve_local.py").read_text(encoding="utf-8")
        self.assertIn('127.0.0.1', server)
        self.assertIn("127.0.0.1", server)
        self.assertFalse(self.catalog["browser_file_scheme_supported"])
        self.assertTrue(self.catalog["local_server_required"])
        self.assertIn('mimetypes.add_type("text/javascript", ".mjs")', self.server)

if __name__ == "__main__":
    unittest.main()
