#!/bin/sh
# One-off: fetches the runner (npm, pinned) and the model (326 MB, Apache 2.0, Hugging Face, pinned and checked).
set -e
cd "$(dirname "$0")"
npm ci --ignore-scripts --no-audit --no-fund
R=1939ad2a8e416c0acfeecc08a694d14ef25f2231
M=models/onnx-community/Kokoro-82M-v1.0-ONNX
mkdir -p "$M/onnx"
for f in config.json tokenizer.json tokenizer_config.json onnx/model.onnx; do
  [ -s "$M/$f" ] || curl -fL -o "$M/$f" "https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/$R/$f"
done
echo "8fbea51ea711f2af382e88c833d9e288c6dc82ce5e98421ea61c058ce21a34cb  $M/onnx/model.onnx" | shasum -a 256 -c -
node voice.mjs "We're closed, hon. Door's chained till morning."
