#!/usr/bin/env bash
set -Eeuo pipefail

# Download pinned English Piper multi-speaker voice models for development.
# This script is a provisioning step; the game must never download these at runtime.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEST="${ROOT}/assets/voices/en"
mkdir -p "$DEST"

fetch_verified() {
  local name="$1"
  local url="$2"
  local expected_sha="$3"
  local target="${DEST}/${name}"
  local partial="${target}.part"

  if [[ -f "$target" ]]; then
    echo "[check] $name already exists; verifying checksum"
  else
    echo "[download] $name"
    curl --fail --location --show-error --retry 5 --retry-delay 3 \
      --continue-at - --output "$partial" "$url"
    mv "$partial" "$target"
  fi

  printf '%s  %s\n' "$expected_sha" "$target" | sha256sum --check --status || {
    echo "[error] SHA-256 mismatch for $name" >&2
    exit 1
  }
}

fetch_metadata() {
  local name="$1"
  local url="$2"
  local target="${DEST}/${name}"
  if [[ -s "$target" ]]; then
    echo "[skip] $name already exists"
    return
  fi
  echo "[download] $name"
  curl --fail --location --show-error --retry 5 --retry-delay 3 \
    --output "${target}.part" "$url"
  mv "${target}.part" "$target"
}

BASE="https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0"

# 904-speaker US English LibriTTS-R model.
fetch_verified "en_US-libritts_r-medium.onnx" \
  "${BASE}/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx" \
  "10bb85e071d616fcf4071f369f1799d0491492ab3c5d552ec19fb548fac13195"
fetch_metadata "en_US-libritts_r-medium.onnx.json" \
  "${BASE}/en/en_US/libritts_r/medium/en_US-libritts_r-medium.onnx.json"
fetch_metadata "en_US-libritts_r-medium.MODEL_CARD" \
  "${BASE}/en/en_US/libritts_r/medium/MODEL_CARD"

# 109-speaker British English VCTK model.
fetch_verified "en_GB-vctk-medium.onnx" \
  "${BASE}/en/en_GB/vctk/medium/en_GB-vctk-medium.onnx" \
  "4e9fc85ab9009385319fc6bae7f55577f8a2d7ee77fd9159a5500eb6531f41e6"
fetch_metadata "en_GB-vctk-medium.onnx.json" \
  "${BASE}/en/en_GB/vctk/medium/en_GB-vctk-medium.onnx.json"
fetch_metadata "en_GB-vctk-medium.MODEL_CARD" \
  "${BASE}/en/en_GB/vctk/medium/MODEL_CARD"

echo
echo "English Piper models downloaded and checksum-verified."
echo "Review the adjacent MODEL_CARD files and license/attribution terms before redistribution."
echo "Models are for build-time packaging only; no runtime network download is permitted."
