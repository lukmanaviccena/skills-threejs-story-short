#!/usr/bin/env bash
# Gabung shot -> mix voice + musik -> bakar caption -> -14 LUFS.
# usage: bash scripts/assemble.sh assets/voice.mp3 [assets/music.mp3] [exports/final.mp4]
# Syarat: work/s1.mp4 work/s2.mp4 ... (hasil render.sh shot, urut nama), assets/captions.ass, fonts/.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); R=$(dirname "$here"); W="$R/work"
V=${1:?voice mp3}; M=${2:-}; OUT=${3:-$R/exports/final.mp4}
[ -f "$V" ] || { echo "voice tidak ada: $V"; exit 1; }
[ -f "$R/assets/captions.ass" ] || { echo "assets/captions.ass belum ada (captions.py)"; exit 1; }
compgen -G "$W/s*.mp4" >/dev/null || { echo "belum ada $W/s*.mp4 (render.sh shot)"; exit 1; }
vdur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V")
: > "$W/list.txt"
for f in $(ls -1 "$W"/s*.mp4 | sort); do echo "file '$(basename "$f")'" >> "$W/list.txt"; done
ffmpeg -y -v error -f concat -safe 0 -i "$W/list.txt" -c copy "$W/body.mp4"
bdur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$W/body.mp4")
awk -v b="$bdur" -v v="$vdur" 'BEGIN{if (b+0.15 < v) printf "PERINGATAN: video %.2f dtk < voice %.2f dtk, sisa narasi terpotong\n",b,v}'
fade=$(awk -v b="$bdur" 'BEGIN{printf "%.2f", (b-1.4>0?b-1.4:0)}')
if [ -n "$M" ]; then
  [ -f "$M" ] || { echo "musik tidak ada: $M"; exit 1; }
  # musik 22%, ducking di bawah voice (sidechain), fade in/out, mix -14 LUFS
  ffmpeg -y -v error -i "$V" -i "$M" -filter_complex \
    "[1:a]atrim=0:$bdur,asetpts=N/SR/TB,aresample=48000,volume=0.22,afade=t=in:d=0.3,afade=t=out:st=$fade:d=1.4[m];\
[0:a]aresample=48000,apad=whole_dur=$bdur,asplit[v1][v2];\
[m][v1]sidechaincompress=threshold=0.04:ratio=4:attack=20:release=400[md];\
[v2][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5[a]" -map "[a]" -ar 48000 "$W/mix.wav"
else
  ffmpeg -y -v error -i "$V" -af "aresample=48000,apad=whole_dur=$bdur,loudnorm=I=-14:TP=-1.5" -ar 48000 "$W/mix.wav"
fi
mkdir -p "$(dirname "$OUT")"
ffmpeg -y -v error -i "$W/body.mp4" -i "$W/mix.wav" \
  -vf "ass=$R/assets/captions.ass:fontsdir=$R/fonts" -map 0:v -map 1:a \
  -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest "$OUT"
echo "final -> $OUT ($bdur dtk)"
