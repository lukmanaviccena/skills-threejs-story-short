#!/usr/bin/env python3
"""Tukar blok SHOT di kit dengan shot baru.
usage: python merge.py shot_section.js out.html [kit.html]
Blok SHOT = dari baris '// ================= SHOT:' sampai (tidak termasuk) baris '// ---------- clouds'.
Tulis out.html di folder shots/ supaya ../vendor/three.min.js tetap ketemu."""
import sys
from pathlib import Path

here = Path(__file__).resolve().parent
kit = Path(sys.argv[3]) if len(sys.argv) > 3 else here.parent / 'kit' / 'kit_base.html'
src = kit.read_text(encoding='utf-8').split('\n')
s = next(i for i, l in enumerate(src) if '// ================= SHOT:' in l)
e = next(i for i, l in enumerate(src) if i > s and l.startswith('// ---------- clouds'))
new = Path(sys.argv[1]).read_text(encoding='utf-8').rstrip('\n').split('\n')
assert not any('// ---------- clouds' in l for l in new), 'shot section tidak boleh berisi penanda clouds'
assert any('SHOT_LEN' in l for l in new), 'shot section harus menetapkan SHOT_LEN'
out = '\n'.join(src[:s] + new + src[e:])
Path(sys.argv[2]).write_text(out, encoding='utf-8')
assert out.count('__draw') == 1, 'kit rusak: __draw hilang/ganda'
print(f'{sys.argv[2]}: {len(new)} baris SHOT dari {kit.name}')
