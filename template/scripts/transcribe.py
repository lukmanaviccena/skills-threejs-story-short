#!/usr/bin/env python3
"""Word timings voice over dengan faster-whisper lokal (tanpa jaringan, tanpa API).
usage: python transcribe.py voice.mp3 <model_dir> words.json [lang]
Output: [[kata, awal, akhir], ...] (format yang dibaca captions.py). Batas shot dipilih dari sini."""
import json
import sys
from pathlib import Path

voice, model, out = (Path(x) for x in sys.argv[1:4])
lang = sys.argv[4] if len(sys.argv) > 4 else 'id'
assert voice.is_file(), f'voice tidak ada: {voice}'
assert model.is_dir(), f'model tidak ada: {model}'
assert not out.exists(), f'{out} sudah ada, jangan timpa'

from faster_whisper import WhisperModel

m = WhisperModel(str(model.resolve()), device='cpu', compute_type='int8', cpu_threads=1, num_workers=1, local_files_only=True)
segs, info = m.transcribe(str(voice.resolve()), language=lang, beam_size=1, word_timestamps=True,
                          vad_filter=True, condition_on_previous_text=False)
words = []
for seg in segs:
    for w in seg.words or []:
        t = w.word.strip()
        if t:
            words.append([t, round(w.start, 3), round(w.end, 3)])
assert words, 'tidak ada kata terdeteksi'
prev = 0.0
for w, s, e in words:
    assert e > s and s > prev - 0.05, f'timing tidak monoton: {w} {s} {e}'
    prev = e
out.parent.mkdir(parents=True, exist_ok=True)
with out.open('x', encoding='utf-8') as f:
    json.dump(words, f, ensure_ascii=False, allow_nan=False)
print(f'{len(words)} kata, {words[-1][2]:.2f} dtk -> {out} (lang={info.language_probability:0.2f})')
print('\n'.join(f'{s:6.2f} {w}' for w, s, e in words))
