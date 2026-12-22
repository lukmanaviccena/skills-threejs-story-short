# Story short Three.js untuk Muse

Short cerita animasi vertikal 9:16, 30–45 detik: karakter 2D flat bergaris tinta di dunia 3D toon (Three.js), caption per kata, satu narator, musik. Hasil MP4 1080×1920, 30 fps, −14 LUFS.

## Isi repo
| Path | Isi |
|---|---|
| `SKILL.md`, `skill.yaml` | Kontrak skill Muse. |
| `template/kit/kit_base.html` | Kit: jalan kota 1923, gedung, karakter, Model T, wagon roti, kereta kuda. |
| `template/shots/` | Enam shot final Garrett Morgan sebagai pola blok SHOT. |
| `template/vendor/three.min.js` | three.js r128 (MIT), offline. |
| `template/fonts/` | Archivo Black + `OFL.txt` (SIL OFL 1.1). |
| `template/scripts/` | `render.mjs`/`render.sh` (Chrome resmi + SwiftShader → ffmpeg), `merge.py` (tukar blok SHOT), `transcribe.py` (faster-whisper → `words.json`), `captions.py` (ASS per kata), `assemble.sh` (gabung, mix, caption, loudness). |
| `references/` | `LESSONS.md` (13 aturan), `KIT_NOTES.md` (fungsi kit), `STORY_AND_SHOTS.md` (contoh naskah + shot list), `palette.txt`, `refs/` (frame acuan), `example/` (words + ASS jadi), `original/` (arsip kit asli). |

## Pasang di Muse
1. Setelah setup produksi video lulus, salin isi repo ke `~/workspace/custom-skills/threejs_story_short/` — `skill.yaml`, `SKILL.md`, `template/`, `references/` langsung di folder itu.
2. Pastikan `muse.skill_search` menemukan `threejs_story_short`. Skill ini `include_in_prompt: false`, jadi dipanggil lewat pencarian skill atau saat pengguna menyebutnya.
3. Tidak ada dependency Node baru: render memakai `puppeteer-core` dari tools produksi, Chrome resmi (`REMOTION_BROWSER_PATH`), FFmpeg, dan `faster-whisper-tiny` dari `$P/models/`.

Setiap video punya folder sendiri di `~/workspace/production-video/projects/<slug>/`. Jangan instal ulang dependency atau browser per video.

## Asal
Kit "Version 6" dari video YouTube *I Made a Ricks Clips Animation for $0 (Step by Step)*, dirapikan ke format skill Muse: three.js divendor, render lewat Chrome resmi produksi, transkripsi paksa diganti faster-whisper lokal, alur dua-AI (Claude + Gemini) diarsipkan di `references/original/`.
