# Story short Three.js untuk Muse

- Baca `video_production` lewat `muse.skill_search` dan pakai setup persisten di `~/workspace/production-video`, bukan instalasi baru. Untuk permintaan naskah saja, berhenti setelah naskah dan daftar shot.
- Hasil: short cerita vertikal **1080×1920, 30 fps, 30–45 detik**, 5–7 shot. Karakter 2D flat bergaris tinta di dalam dunia 3D toon (Three.js), satu narator, caption per kata, musik ringan. Tanpa watermark. Tanyakan bahasa narasi bila brief tidak jelas. Jangan memakai layanan berbayar, mengunggah data, atau memublikasikan hasil tanpa izin.

## Kenapa gaya ini menahan penonton
| Aturan | Arti praktis |
|---|---|
| Tiap shot tempat, tinggi, dan arah sendiri | Jangan satu sudut yang sama sepanjang video. Ganti `B0`, jarak, tinggi kamera. |
| Tunjukkan, jangan cuma ucapkan | "Hampir tabrakan" wajib terlihat hampir tabrakan; "tiang ketiga" wajib terlihat tiangnya. |
| Tak ada yang menabrak apa pun | Periksa dari sudut kamera; kartu 2D berjarak 3 m masih bisa bertumpuk di layar. Beri jalur dan berhenti 0,5–1 m sebelum objek. |
| Kamera terus bergerak | Jangan diam lebih dari 1 detik. Setelah aksi berhenti: push-in, whip, atau potong. |
| Kuda dan karakter 2D hanya dari profil, kamera rendah | Dari depan/atas jadi kardus. Kuda reared merusak bentuk, jangan dipakai. |
| Tak ada yang keluar frame | Wajah, topi, papan, dan caption. Cek tiap 0,5 detik lewat contact sheet. |
| Akhiri di gambar yang disebut kata terakhir | Kata terakhir "lampu kuning" → frame terakhir kuning, bukan merah. |

Rincian 13 aturan dan cara kerja dua-AI lama: `references/LESSONS.md`.

## Anatomi shot
Satu shot = satu file HTML self-contained: **kit + blok SHOT**. Batasnya: dari `// ================= SHOT:` sampai baris `// ---------- clouds`. Hanya blok itu yang diedit; sisanya milik kit.

- `SHOT_LEN` = durasi shot. Cast: `actor(spec,x,z,faces,t0,arms,opts)`, `walker(kind,P,v,phase)`, `modelT({color,driver})`, `carriage({driver})`.
- Kamera di awal blok SHOT: `B0` yaw, `F0` fov, `PIT` pitch, `CAM0` posisi, `SHIFT0` lens shift. `atF(xFraction, depth)` menaruh orang di fraksi layar. Kamera jangan di `x < -9.4` (masuk gedung sudut).
- Semua yang bergerak ditulis di `function shotAt(t)` — murni fungsi waktu. Jangan panggil random setelah cast dan kendaraan dibuat.
- Tiap karakter baru: `sunify(root)`. Tiap kendaraan tiap frame: `v.view(camera)`.
- Ekspor frame: `window.__draw(t, q)` mengembalikan JPEG 1080×1920 (renderer memakai pixel ratio 2). `window.__manual=1` mematikan loop untuk render.
- three.js r128 sudah divendor di `vendor/three.min.js` (MIT). Jangan kembali ke CDN atau memuat skrip dari jaringan.
- Kit berisi: jalan + trotoar 1923, gedung dan papan, karakter depan/samping, Model T, wagon roti, kereta kuda + kuda. Era, kota, atau karakter lain = kerja kit baru: ganti bangunan, props, palet. Panduan fungsi kit: `references/KIT_NOTES.md`; palet: `references/palette.txt`; frame acuan gaya: `references/refs/`.
- Contoh 6 shot final (Garrett Morgan) ada di `template/shots/` — pakai sebagai pola blok SHOT, bukan untuk ditiru isinya.

## Suara
- Ikuti pilihan pengguna. Kalau sudah ada rekaman, langsung pakai. Kalau belum: tanya sekali "suara lokal, TTS Muse, atau naskah untuk ElevenLabs?".
- **Lokal:** rekaman di workspace atau TTS offline yang sudah teruji. Kalau tidak ada, tawarkan suara bawaan Muse (spoken_audio) dengan izin; jangan anggap offline atau gratis.
- **ElevenLabs manual:** kirim hanya naskah siap salin dalam satu blok, tanpa label shot, nomor, atau petunjuk. Jangan akses ElevenLabs, minta API key, atau render sebelum rekaman diterima.
- Musik hanya dari katalog lokal yang disetujui (mis. YouTube Audio Library). Catat judul, sumber, dan atribusi di `project.json`.

## Produksi
1. **Naskah dan shot list.** 5–7 kalimat, total 30–45 detik saat dibaca. Kalimat pertama = hook. Tiap kalimat harus bisa DILIHAT di layar. Tulis `assets/script.txt` satu kalimat per baris dan tabel shot (waktu, isi, kamera) di `project.json`. Untuk permintaan naskah, berhenti di sini.

2. **Folder project.** Satu folder per video, tanpa menimpa hasil lama. Jangan mengedit `template/`.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
K="$HOME/workspace/custom-skills/threejs_story_short"
slug=garrett-yellow-light  # Ganti sesuai brief.
[[ "$slug" =~ ^[a-z0-9]+(-[a-z0-9]+)*$ ]]
Q="$P/projects/$slug"
mkdir "$Q"
cp -R "$K/template/." "$Q/"
cd "$Q"
mkdir -p assets work/tmp previews exports
export TMPDIR="$PWD/work/tmp" TMP="$PWD/work/tmp" TEMP="$PWD/work/tmp"
```

3. **Transkripsi voice over.** Butuh `assets/voice.mp3` (konversi non-MP3 dengan FFmpeg, jangan ubah rekaman asli). Kalau suara berubah, arsipkan `assets/words.json` lama ke `work/` dulu.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/$slug"
ls "$P/models/faster-whisper-tiny" >/dev/null
"$P/python-venv/bin/python" scripts/transcribe.py assets/voice.mp3 "$P/models/faster-whisper-tiny" assets/words.json en
```

   Baca output `kata@detik`. Batas shot = awal kalimat. `SHOT_LEN` tiap shot = akhir kalimat terakhir di shot itu − awal shot. Kalau shot terasa terlalu cepat, render dengan timeScale < 1 (5 dtk → 7,74 dtk pakai 0.646), jangan duplikasi frame. Ganti `en` bila narasi bukan bahasa Inggris.

4. **Bangun shot.** Ambil blok SHOT dari shot contoh yang paling dekat ke `work/s01.js`, ganti isinya, sisipkan ke kit, lihat still, perbaiki, ulangi.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/$slug"
python scripts/merge.py work/s01.js shots/s01_hook.html   # tukar blok SHOT di kit
bash scripts/render.sh still shots/s01_hook.html 2.0 previews/s01_2.0.jpg
```

   Periksa still pada 0,5 detik pertama dan terakhir tiap shot: wajah, topi, papan, caption tidak keluar frame; tidak ada kendaraan bertumpuk; kuda profil.

5. **Render per shot.** Satu per satu, jangan paralel. Chrome resmi dari setup (`REMOTION_BROWSER_PATH`) dengan SwiftShader, ±1 fps pada 4 vCPU tanpa GPU: video 34 detik (±1020 frame) sekitar 15–25 menit. Hentikan proses lain dulu bila RAM tersedia < 400 MiB (dicek `render.sh`).

```bash
bash scripts/render.sh shot shots/s01_hook.html work/s1.mp4 4.87
bash scripts/render.sh shot shots/s02_stop_go.html work/s2.mp4 7.57
```

6. **Caption.** Gaya kit: Archivo Black 86 px, putih, outline hitam 7 px, kata yang diucapkan kuning `#FFE500`, 1–3 kata per potong, margin bawah 400 px. Potongan lebar dikecilkan otomatis. Jendela naik `a-b,c-d` untuk close-up wajah atau prop.

```bash
python scripts/captions.py assets/words.json assets/captions.ass "7.0-9.2,24.85-28.2"
```

7. **Rakit dan mix.** Semua `work/s*.mp4` digabung urut nama, musik 22 % dengan ducking di bawah narasi, caption dibakar, seluruh mix **−14 LUFS, true peak −1.5**.

```bash
bash scripts/assemble.sh assets/voice.mp3 assets/music.mp3 exports/final.mp4
```

8. **Periksa sebelum menyerahkan.**

```bash
ffprobe -v error -show_entries stream=width,height,r_frame_rate:format=duration -of default=nw=1 exports/final.mp4
ffmpeg -hide_banner -nostats -i exports/final.mp4 -filter_complex ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
ffmpeg -v error -y -i exports/final.mp4 -vf "fps=2,scale=270:-1,tile=6x6" previews/sheet_%02d.jpg
```

- [ ] Tiap shot beda tempat/tinggi/arah; kamera tidak diam > 1 detik.
- [ ] Tiap kalimat terlihat, bukan hanya terdengar.
- [ ] Tidak ada tabrakan atau tumpukan dari sudut kamera; orang di depan kendaraan.
- [ ] Contact sheet tiap 0,5 detik bersih: tak ada wajah, topi, papan, atau caption keluar frame.
- [ ] Caption tidak menutupi wajah; kata terakhir cocok dengan frame terakhir.
- [ ] 1080×1920, 30 fps, −14 LUFS, true peak ≤ −1.5.
- [ ] `project.json` mencatat brief, shot list, font, musik + atribusi, dan versi.

## Aset dan lisensi
- `template/fonts/ArchivoBlack.ttf` — Archivo Black, SIL OFL 1.1 (`OFL.txt` disertakan). Jangan ganti font caption tanpa mengecek lebar baris.
- `template/vendor/three.min.js` — three.js r128, MIT. Teks lisensi wajib ikut bila file disalin.

## Available connectors

- Tidak ada connector wajib. Semua lokal: Chrome resmi, FFmpeg, faster-whisper di `$P/python-venv`.

## Alternatives for better results

- WebGL software terlalu lambat: turunkan resolusi uji untuk still dan laporkan, jangan ubah spesifikasi akhir tanpa izin.
- Narasi belum ada: pakai rekaman pengguna atau naskah untuk ElevenLabs manual; jangan merender dengan suara yang tidak disetujui.
- Suara narasi milik pengguna; musik wajib dari katalog yang diizinkan.

## Jangan
- Jangan `npm install`, mengunduh browser/font/model, atau menyentuh `template/` saat produksi.
- Jangan merender dua shot bersamaan, dan jangan mengubah kit di luar blok SHOT tanpa alasan.
- Jangan memakai footage, musik, atau suara tanpa izin; jangan unggah atau publikasikan tanpa izin pengguna.
