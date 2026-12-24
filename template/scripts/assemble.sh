#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C
cd "$(dirname "$0")/.."
die() { echo "$*" >&2; exit 1; }
[[ $# -ge 4 ]] || die 'assemble.sh VOICE MUSIC_ATAU_- OUTPUT work/s01.mp4 [work/s02.mp4 ...]'
voice=$1 music=$2 out=$3
shift 3
[[ -s $voice && -s assets/captions.ass && -s fonts/ArchivoBlack.ttf ]] || die 'Periksa rekaman, caption dan font'
[[ $music == - || -s $music ]] || die 'Musik tidak ditemukan'
[[ $out == *.mp4 && ! -e $out && ! -L $out ]] || die "Output harus MP4 baru: $out"
[[ ! -e $out.qa.json && ! -L $out.qa.json ]] || die "Laporan sudah ada: $out.qa.json"
py="${P:-$HOME/workspace/production-video}/python-venv/bin/python"
[[ -x $py ]] || die 'Python CORE tidak tersedia'
mkdir -p "$(dirname "$out")"
node scripts/guard.mjs "$(dirname "$out")"
tmp=$(mktemp -d "$(dirname "$out")/.mix.XXXXXXXX")
list=''
trap 'rm -f "$list"; rm -rf "$tmp"' EXIT
list=$(mktemp work/concat.XXXXXXXX)
index=0
format=''
for file in "$@"; do
  ((++index))
  printf -v expected 'work/s%02d.mp4' "$index"
  [[ $file == "$expected" && -s $file ]] || die "Shot hilang atau urutan salah: perlu $expected"
  meta=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate -of csv=p=0 "$file")
  [[ $meta =~ ^h264,(360,640|540,960|720,1280|1080,1920),([1-9]|[12][0-9]|30)/1$ ]] || die "Format shot tidak valid: $meta"
  [[ -z $format || $format == "$meta" ]] || die "Resolusi atau FPS berbeda: $file"
  format=$meta
  printf "file '%s'\n" "${file##*/}" >> "$list"
done
ff=(ffmpeg -nostdin -v error -n -threads 1 -filter_threads 1 -filter_complex_threads 1)
"${ff[@]}" -f concat -safe 1 -i "$list" -map 0:v:0 -c copy "$tmp/body.mp4"
duration() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }
body=$(duration "$tmp/body.mp4")
vo=$(duration "$voice")
awk -v b="$body" -v v="$vo" 'BEGIN {exit !(v>0 && b>=v)}' || die "Video ${body}s lebih pendek dari rekaman ${vo}s atau durasi salah. Perpanjang shot terakhir."
inputs=(-i "$voice")
filter="[1:a]aresample=48000,apad=whole_dur=$body"
if [[ $music != - ]]; then
  inputs+=(-i "$music")
  fade=$(awk -v b="$body" 'BEGIN{print (b>1.4 ? b-1.4 : 0)}')
  filter+=",asplit[v][side];[2:a]aresample=48000,atrim=duration=$body,asetpts=N/SR/TB,apad=whole_dur=$body,volume=0.22,afade=t=in:d=0.3,afade=t=out:st=$fade:d=1.4[m];[m][side]sidechaincompress=threshold=0.04:ratio=4:attack=20:release=400[duck];[v][duck]amix=inputs=2:duration=first:normalize=0"
fi
filter+=",aformat=channel_layouts=stereo[a]"
"${ff[@]}" -i "$tmp/body.mp4" "${inputs[@]}" -filter_complex "$filter" -map '[a]' -c:a pcm_f32le "$tmp/mix.wav"
af=$("$py" scripts/media.py "$tmp/mix.wav")
"${ff[@]}" -i "$tmp/body.mp4" -i "$tmp/mix.wav" -map 0:v:0 -map 1:a:0 -af "$af" \
  -vf 'setpts=N/FRAME_RATE/TB,ass=assets/captions.ass:fontsdir=fonts,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709' -c:v libx264 -threads 1 -preset veryfast -crf 17 -pix_fmt yuv420p \
  -x264-params 'colorprim=bt709:transfer=bt709:colormatrix=bt709' -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -ac 2 -ar 48000 -b:a 192k -movflags +faststart "$tmp/final.mp4"
frames() { ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$1"; }
expected=$(frames "$tmp/body.mp4")
IFS=, read -r codec width height rate <<< "$format"
"$py" scripts/media.py "$tmp/final.mp4" "${width}x$height" "${rate%/1}" "$expected" "$out.qa.json"
ln -T "$tmp/final.mp4" "$out"
echo "$out: $format, $expected frame, ${body}s"
