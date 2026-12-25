#!/usr/bin/env python3
"""Gabungkan satu blok SHOT lokal dengan kit. HTML berada satu tingkat di bawah root project."""
import argparse
from pathlib import Path
import re
import sys

root = Path(__file__).resolve().parents[1]
p = argparse.ArgumentParser(description=__doc__)
p.add_argument('shot', type=Path)
p.add_argument('output', type=Path)
p.add_argument('kit', type=Path, nargs='?', default=root / 'kit/kit_base.html')
a = p.parse_args()
if a.output.resolve().parent.parent != root or a.output.suffix != '.html':
    p.error('Gunakan work/nama.html agar ../vendor bisa dibaca')
start, end = '// ================= SHOT:', '// ---------- clouds'
try:
    kit = a.kit.read_text(encoding='utf-8')
    generated = str(a.shot) == '-'
    shot = (sys.stdin.buffer.read().decode('utf-8') if generated else a.shot.read_text(encoding='utf-8')).strip()
    if kit.count(start) != 1 or kit.count(end) != 1 or kit.index(start) >= kit.index(end):
        p.error('Batas SHOT di kit tidak valid')
    if not shot.startswith(start) or end in shot or not re.search(r'\bSHOT_LEN\s*=', shot) or 'function shotAt(' not in shot:
        p.error('Butuh blok SHOT lengkap, termasuk SHOT_LEN dan shotAt(t)')
    html = kit[:kit.index(start)] + shot + '\n' + kit[kit.index(end):]
    if html.count('window.__draw=') != 1:
        p.error('Kit rusak: __draw hilang atau ganda')
    a.output.parent.mkdir(parents=True, exist_ok=True)
    if generated:
        if a.output.exists() or a.output.is_symlink():
            p.error('HTML sudah ada, gunakan revisi baru')
        with a.output.with_suffix('.js').open('x', encoding='utf-8') as source:
            source.write(shot + '\n')
    with a.output.open('x', encoding='utf-8') as f:
        f.write(html)
except OSError as err:
    p.error(str(err))
print(f'{a.shot} + {a.kit} -> {a.output}')
