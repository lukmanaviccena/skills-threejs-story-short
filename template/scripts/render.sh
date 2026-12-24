#!/usr/bin/env bash
set -euo pipefail
export P="${P:-$HOME/workspace/production-video}"
if [[ -f "$P/config/production.env" ]]; then source "$P/config/production.env"; fi
here=$(cd "$(dirname "$0")" && pwd)
for cmd in node ffmpeg ffprobe; do command -v "$cmd" >/dev/null || { echo "Tidak ada: $cmd" >&2; exit 1; }; done
[[ -f "$here/../vendor/three.min.js" ]] || { echo 'vendor/three.min.js hilang' >&2; exit 1; }
exec node "$here/render.mjs" "$@"
