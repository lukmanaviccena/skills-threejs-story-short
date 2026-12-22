#!/usr/bin/env bash
# still: bash scripts/render.sh still <shot.html> <detik> <out.jpg>
# shot:  bash scripts/render.sh shot  <shot.html> <out.mp4> <lenSeconds> [timeScale]
set -euo pipefail
P="${P:-$HOME/workspace/production-video}"
# shellcheck disable=SC1091
if [ -f "$P/config/production.env" ]; then . "$P/config/production.env"; fi
here=$(cd "$(dirname "$0")" && pwd)
for c in node ffmpeg; do command -v "$c" >/dev/null || { echo "tidak ada di PATH: $c"; exit 1; }; done
[ -x "${REMOTION_BROWSER_PATH:-/nonexistent}" ] || { echo "REMOTION_BROWSER_PATH tidak valid (browser resmi dari produksi)"; exit 1; }
[ -f "$here/../vendor/three.min.js" ] || { echo "vendor/three.min.js hilang"; exit 1; }
[ "$#" -ge 1 ] || { sed -n '2,3p' "$0"; exit 1; }
free=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo 2>/dev/null || true)
case "$free" in ''|*[!0-9]*) free=99999;; esac
if [ "$free" -lt 400 ]; then echo "RAM tersedia ${free} MiB < 400: hentikan proses lain dulu"; exit 1; fi
exec node "$here/render.mjs" "$@"
