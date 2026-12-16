"""Regression checks for reliable headless PulseAudio startup."""
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[1]


class CiPulseStartupTests(unittest.TestCase):
    def test_daemon_starts_without_a_stale_client_server_override(self):
        script = (ROOT / "tools/start_ci_pulse.sh").read_text(encoding="utf-8")
        unset = script.index("env -u PULSE_SERVER pulseaudio")
        first_client = script.index('PULSE_SERVER="${PULSE_SERVER}" pactl info')
        self.assertLess(unset, first_client)
        self.assertIn('PULSE_SOCKET="${XDG_RUNTIME_DIR}/pulse/native"', script)

    def test_socket_is_waited_for_before_loading_null_sink(self):
        script = (ROOT / "tools/start_ci_pulse.sh").read_text(encoding="utf-8")
        self.assertIn("for attempt in $(seq 1 20)", script)
        self.assertLess(script.index("ready=1"), script.index("load-module module-null-sink"))
        self.assertIn("did not create its native socket", script)

    def test_ci_exports_audio_environment_only_after_sink_is_ready(self):
        script = (ROOT / "tools/start_ci_pulse.sh").read_text(encoding="utf-8")
        self.assertLess(script.index("load-module module-null-sink"), script.index('>> "${GITHUB_ENV}"'))
        self.assertIn("set-default-sink preview_sink", script)


if __name__ == "__main__":
    unittest.main()
