#!/usr/bin/env python3
import argparse
import json
import math
import subprocess
from pathlib import Path

p = argparse.ArgumentParser(description='Indeks kata mulai 1. Batas akhir eksklusif.')
p.add_argument('words', type=Path)
p.add_argument('voice', type=Path)
p.add_argument('output', type=Path)
p.add_argument('anchors', nargs='*', type=int, help='kata pertama shot kedua dan seterusnya')
p.add_argument('--fps', type=int, default=24)
p.add_argument('--script', type=Path, help='naskah untuk memeriksa hasil koreksi Whisper')
p.add_argument('--align', type=Path, help='simpan timing naskah; koreksi ejaan identik dan gabungan token saja')
p.add_argument('--video', type=Path, help='periksa MP4 dan buat contact sheet di samping JSON')
a = p.parse_args()
if a.output.suffix != '.json' or a.output.exists() or not 1 <= a.fps <= 30:
    p.error('Gunakan JSON baru dan FPS 1–30')
words = json.loads(a.words.read_text(encoding='utf-8-sig'))
if not isinstance(words, list) or not words:
    p.error('Perlu [[kata,awal,akhir], ...]')
length = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                        '-of', 'csv=p=0', '-i', a.voice], text=True))
if not 0 < length < 86400:
    p.error('Durasi rekaman tidak valid')
script = a.script.read_text(encoding='utf-8-sig').split() if a.script else None
prev = 0
for i, row in enumerate(words, 1):
    if not isinstance(row, list) or len(row) != 3:
        p.error(f'Format kata {i}')
    word, start, end = row
    if not isinstance(word, str) or not word.strip() or not all(type(t) in (int, float) for t in row[1:]) or not prev <= start < end <= length:
        p.error(f'Kata atau waktu tidak valid: {i}')
    prev = end
estimated = []
if a.align:
    if not script or a.video or a.align.suffix != '.json' or a.align.exists() or a.align.resolve() == a.output.resolve():
        p.error('Gunakan --script dan JSON alignment baru sebelum produksi')
    def clean(token):
        return ''.join(c for c in token.casefold() if c.isalnum())
    aligned = []
    for word, start, end in words:
        token = clean(word)
        if not token:
            p.error('Periksa tanda baca terpisah dalam transkripsi')
        offset = 0
        while offset < len(token):
            i = len(aligned)
            piece = clean(script[i]) if i < len(script) else ''
            if not piece or not token.startswith(piece, offset):
                p.error(f'Cocokkan kata {i+1} secara manual dengan rekaman')
            lo = start + (end-start)*offset/len(token)
            offset += len(piece)
            hi = end if offset == len(token) else start + (end-start)*offset/len(token)
            if len(piece) != len(token):
                estimated.append(i+1)
            if round(lo*100) >= round(hi*100):
                p.error(f'Durasi kata {i+1} terlalu singkat untuk ASS')
            aligned.append([script[i], lo, hi])
    words = aligned
if script is not None and script != [w[0] for w in words]:
    p.error('Cocokkan kata dan jumlah token dengan naskah')
if any(not 2 <= i <= len(words) for i in a.anchors):
    p.error('Indeks jangkar di luar naskah')
cuts = [0] + [round(words[i-1][1]*a.fps) for i in a.anchors] + [math.ceil(length*a.fps)]
shots = []
for i, (lo, hi, anchor) in enumerate(zip(cuts, cuts[1:], [1]+a.anchors), 1):
    if hi <= lo:
        p.error('Batas shot harus meningkat minimal satu frame')
    shots.append(dict(id=f's{i:02}', word_index=anchor, anchor_word=words[anchor-1][0], frame_start=lo,
                      frame_end_exclusive=hi, frames=hi-lo, duration_s=(hi-lo)/a.fps))
review = sorted({n for s in shots for n in (s['frame_start'], s['frame_end_exclusive']-1)})
if a.video:
    sheet = a.output.with_suffix('.jpg')
    if sheet.exists() or sheet.is_symlink():
        p.error('Contact sheet sudah ada')
    stream = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries',
        'stream=nb_frames,avg_frame_rate', '-of', 'json', '-i', a.video]))['streams'][0]
    if int(stream['nb_frames']) != cuts[-1] or stream['avg_frame_rate'] != f'{a.fps}/1':
        p.error('Jumlah frame atau FPS video berbeda dari timeline')
    select = '+'.join(f'eq(n,{n})' for n in review)
    vf = f"select='{select}',scale=270:480,tile=2x{(len(review)+1)//2}"
    data = subprocess.check_output(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-threads', '1', '-i', a.video,
        '-filter_threads', '1', '-vf', vf, '-frames:v', '1', '-fps_mode', 'passthrough', '-threads', '1',
        '-q:v', '2', '-c:v', 'mjpeg', '-f', 'image2pipe', '-'])
    if not data.endswith(b'\xff\xd9'):
        p.error('Contact sheet gagal')
    with sheet.open('xb') as f:
        f.write(data)
if a.align:
    with a.align.open('x', encoding='utf-8') as f:
        json.dump(words, f, ensure_ascii=False)
    print('Periksa estimasi indeks kata:', estimated)
with a.output.open('x', encoding='utf-8') as f:
    json.dump(dict(fps=a.fps, total_frames=cuts[-1], shots=shots, reviewFrames=review, estimatedWordIndices=estimated), f, indent=2)
print(f'{len(shots)} shot, {cuts[-1]} frame: {a.output}')
