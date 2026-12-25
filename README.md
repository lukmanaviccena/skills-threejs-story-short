# Three.js Story Short untuk Muse

Animasi cerita vertikal 30–45 detik dengan karakter 2D bergaris tinta dalam lingkungan 3D toon. Enam contoh Garrett Morgan menggunakan kit jalan kota Amerika 1920-an. Cerita dengan era atau lingkungan lain membutuhkan penyesuaian aset.

## Profil CPU

| Tahap | Default |
|---|---|
| Still | 360×640, bayangan 512 |
| Produksi | 720×1280, 24 fps, bayangan 1024 |
| Opsional | `WIDTH=1080 FPS=30`, bayangan 1536 |
| Video | H.264 veryfast satu thread, CRF 16 untuk shot, 17 untuk final, BT.709, FastStart |
| Audio | Rekaman pengguna, musik opsional, AAC stereo 48 kHz 192 kbps |

Chrome produksi memakai SwiftShader dan Puppeteer Core dari `$P/tools/hf`. Render satu shot per proses. Tidak perlu GPU, CDN atau instalasi npm per video. Gunakan Node, FFmpeg dengan libass, FFprobe, Pillow dan Faster Whisper Tiny dari setup `muse-love`. Transkripsi hanya diperlukan jika belum ada timing per kata.

## Pasang dan uji

Pakai installer `muse-love` jika pin sudah menunjuk versi ini. Untuk uji lokal sebelum publikasi, salin isi repo tanpa `.git` ke direktori baru `~/workspace/custom-skills/threejs_story_short/`. Jangan menimpa versi terpasang. Cari `threejs_story_short` lewat `muse.skill_search`, lalu ikuti [SKILL.md](SKILL.md).

Dari root skill, jalankan pemeriksaan offline. Tes memakai direktori sementara, bukan folder project produksi.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
"$P/python-venv/bin/python" check.py
```

Tambahkan `--render` untuk menguji Chrome, preview, dua shot 12 frame, kontinuitas objek, checkpoint, assembly dan contact sheet. Tes membuat sinyal uji lokal, tanpa unduhan model atau rekaman pengguna.

## Isi paket

- `template/kit/kit_base.html` berisi engine bersama. `template/shots/*.js` hanya berisi koreografi. `merge.py` menghasilkan HTML di `work/` agar path vendor tetap benar.
- `template/scripts/` berisi transkripsi, timeline kumulatif, caption, validasi posisi, render, perakitan dan QA. Lihat SKILL.md untuk input generator, mode continuity dan pemeriksaan frame batas. CLI assembly sekarang membutuhkan daftar shot eksplisit. Jangan mencampur script lama dan baru di satu project.
- `references/` berisi catatan kamera dan aset, palet, still resolusi penuh, contact sheet, contoh timing dan caption referensi.
- `template/vendor/three.min.js`: Three.js r128 (MIT). `template/fonts/ArchivoBlack.ttf`: Archivo Black (SIL OFL 1.1). Pertahankan pemberitahuan lisensi saat menyalin aset.
