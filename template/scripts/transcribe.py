#!/usr/bin/env python3
"""Word timings voice over dengan faster-whisper lokal (tanpa jaringan, tanpa API).
usage: python transcribe.py voice.mp3 <model_dir> words.json [lang]
Output: [[kata, awal, akhir], ...] (format yang dibaca captions.py). Batas shot dipilih dari sini."""
import json
import sys
from pathlib import Path

voice, model, out = (Path(x) for x in sys.argv[1:4])
lang = sys.argv[4] if len(sys.argv) > 4 else 'id'
if not voice.is_file() or not model.is_dir():
    raise SystemExit('Periksa rekaman dan model Tiny lokal')
if out.exists() or out.is_symlink():
    raise SystemExit(f'{out} sudah ada, jangan timpa')

import subprocess
import numpy as np

pcm = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-xerror', '-i', str(voice.resolve()),
                      '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-f', 's16le', 'pipe:1'],
                     stdout=subprocess.PIPE, check=True).stdout
audio = np.frombuffer(pcm, dtype='<i2').astype(np.float32) / 32768.0
if not audio.size or not audio.any():
    raise SystemExit('Rekaman kosong atau senyap')
from faster_whisper import WhisperModel

m = WhisperModel(str(model.resolve()), device='cpu', compute_type='int8', cpu_threads=1, num_workers=1, local_files_only=True)
segs, info = m.transcribe(audio, language=lang, beam_size=1, word_timestamps=True,
                          vad_filter=True, condition_on_previous_text=False)
words = []
for seg in segs:
    for w in seg.words or []:
        t = w.word.strip()
        if t:
            words.append([t, round(w.start, 3), round(w.end, 3)])
if not words:
    raise SystemExit('Tidak ada kata terdeteksi')
last_start = -1
prev = 0.0
for w, s, e in words:
    if not (0 <= s < e <= audio.size / 16000 + .001 and s > prev - .05 and round(s*100) > last_start):
        raise SystemExit(f'Periksa timing: {w} {s} {e}')
    last_start = round(s*100)
    prev = e
out.parent.mkdir(parents=True, exist_ok=True)
with out.open('x', encoding='utf-8') as f:
    json.dump(words, f, ensure_ascii=False, allow_nan=False)
print(f'{len(words)} kata, {words[-1][2]:.2f} dtk -> {out} (lang={info.language_probability:0.2f})')
print('\n'.join(f'{s:6.2f} {w}' for w, s, e in words))
