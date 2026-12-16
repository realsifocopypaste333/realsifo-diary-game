#!/usr/bin/env bash
# Start a private PulseAudio null sink for headless browser audio tests.
# Do not export PULSE_SERVER until the daemon has created its socket: the
# PulseAudio launcher otherwise tries to connect to the nonexistent socket.
set -euo pipefail

: "${RUNNER_TEMP:?RUNNER_TEMP must be set by GitHub Actions}"
: "${GITHUB_ENV:?GITHUB_ENV must be set by GitHub Actions}"

export XDG_RUNTIME_DIR="${RUNNER_TEMP}/xdg-runtime"
PULSE_SOCKET="${XDG_RUNTIME_DIR}/pulse/native"
PULSE_SERVER="unix:${PULSE_SOCKET}"

mkdir -p "${XDG_RUNTIME_DIR}/pulse"
chmod 700 "${XDG_RUNTIME_DIR}" "${XDG_RUNTIME_DIR}/pulse"

# Start the daemon without inheriting a client endpoint that does not exist yet.
env -u PULSE_SERVER pulseaudio --daemonize=yes --exit-idle-time=-1 --log-target=stderr

ready=0
for attempt in $(seq 1 20); do
  if PULSE_SERVER="${PULSE_SERVER}" pactl info >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 0.25
done
if [[ "${ready}" != 1 ]]; then
  echo "PulseAudio did not create its native socket at ${PULSE_SOCKET}" >&2
  env -u PULSE_SERVER pulseaudio --check || true
  ls -la "${XDG_RUNTIME_DIR}/pulse" >&2 || true
  exit 1
fi

sink_module="$(PULSE_SERVER="${PULSE_SERVER}" pactl load-module module-null-sink sink_name=preview_sink)"
if [[ ! "${sink_module}" =~ ^[0-9]+$ ]]; then
  echo "PulseAudio did not load the preview null sink" >&2
  exit 1
fi
PULSE_SERVER="${PULSE_SERVER}" pactl set-default-sink preview_sink
{
  printf 'XDG_RUNTIME_DIR=%s\n' "${XDG_RUNTIME_DIR}"
  printf 'PULSE_SERVER=%s\n' "${PULSE_SERVER}"
} >> "${GITHUB_ENV}"
PULSE_SERVER="${PULSE_SERVER}" pactl info
