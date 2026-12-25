#!/usr/bin/env python3
"""Caption per kata (ASS) gaya kit: Archivo Black 86 px, putih, outline hitam 7 px + shadow 3 px,
kata yang diucapkan kuning #FFE500, 1-3 kata per potong (potong setelah , . : ?), margin bawah 400 px,
celah kecil disambung (tanpa kedip), potongan > 960 px dikecilkan supaya tidak keluar frame.
usage: python captions.py words.json captions.ass [raise_windows]
raise_windows: 'a-b,c-d' detik, caption naik ke y=640 saat close-up wajah/prop."""
import json
import re
import sys
from pathlib import Path

from PIL import ImageFont

font_path = Path(__file__).resolve().parent.parent / 'fonts' / 'ArchivoBlack.ttf'
W = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
if not isinstance(W, list) or not W:
    sys.exit('words.json harus [[kata, awal, akhir], ...]')
prev = -1
for i, row in enumerate(W, 1):
    if not isinstance(row, list) or len(row) != 3:
        sys.exit(f'Format kata ke-{i} salah')
    word, start, end = row
    if not isinstance(word, str) or not word.strip() or any(c in word for c in '{}\\\r\n'):
        sys.exit(f'Teks ASS tidak valid pada kata ke-{i}')
    if not all(type(t) in (int, float) and 0 <= t < 86400 for t in (start, end)) or start >= end or round(start*100) <= prev:
        sys.exit(f'Timestamp tidak valid pada kata ke-{i}')
    prev = round(start*100)
out = Path(sys.argv[2])
raise_w = [tuple(map(float, x.split('-'))) for x in (sys.argv[3].split(',') if len(sys.argv) > 3 else [])]
if any(not 0 <= a < b < 86400 for a, b in raise_w):
    sys.exit('Jendela caption tidak valid')
F = ImageFont.truetype(str(font_path), 86, layout_engine=ImageFont.Layout.BASIC)

chunks, cur = [], []
for w in W:
    cur.append(w)
    if len(cur) == 3 or w[0][-1] in ',.:?':
        chunks.append(cur)
        cur = []
if cur:
    chunks.append(cur)

def ts(t):
    minutes, cs = divmod(round(t * 100), 6000)
    return f'{minutes // 60}:{minutes % 60:02d}:{cs // 100:02d}.{cs % 100:02d}'
ev = []
for c in chunks:
    for i, w in enumerate(c):
        st = w[1]
        en = c[i + 1][1] if i + 1 < len(c) else w[2] + 0.12
        txt = ' '.join(('{\\c&H00E5FF&}' + x[0].upper() + '{\\c&HFFFFFF&}') if j == i else x[0].upper()
                       for j, x in enumerate(c))
        ev.append([st, en, txt])
for i in range(len(ev) - 1):
    if ev[i][1] > ev[i + 1][0] or ev[i + 1][0] - ev[i][1] < 0.25:
        ev[i][1] = ev[i + 1][0]

hdr = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: C,Archivo Black,86,&H00FFFFFF,&H00FFFFFF,&H00000000,&H64000000,0,0,0,0,100,100,1,0,1,7,3,2,60,60,400,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
lines = []
for st, en, txt in ev:
    pre = ''
    for a, b in raise_w:
        if a <= st < b:
            pre = '{\\pos(540,640)}'
    plain = re.sub(r'\{[^}]*\}', '', txt)
    w = F.getlength(plain) + 14 + len(plain)
    if w > 960:
        pre += '{\\fs%d}' % int(86 * 960 / w)
    lines.append(f"Dialogue: 0,{ts(st)},{ts(en)},C,,0,0,0,,{pre}{txt}")
out.parent.mkdir(parents=True, exist_ok=True)
with out.open('x', encoding='utf-8') as f:
    f.write(hdr + '\n'.join(lines) + '\n')
print(f'{len(lines)} event -> {out}')
