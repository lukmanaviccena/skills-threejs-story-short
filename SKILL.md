# Story short Three.js untuk Muse

Cari `video_production` dengan `muse.skill_search`. Gunakan CORE di `~/workspace/production-video` tanpa instalasi ulang. Hasil standar: cerita vertikal 9:16, 30–45 detik, 5–7 shot, 720×1280 24 fps. Satu narator, caption per kata, karakter bergaris tinta di lingkungan 3D toon. Tanpa watermark. Jika hanya diminta naskah, berhenti setelah naskah dan daftar shot.

## 1. Cerita, aset dan gerakan

Mulai dari peristiwa yang terlihat pada detik pertama. Susun sebab, hambatan, keputusan dan akibat. Untuk sejarah, cek sumber sebelum menyatakan tanggal, atribusi atau angka. Bedakan rekonstruksi dari fakta. Buat `project.json` berisi brief, sumber, versi, lokasi aset, kredit, parameter dan daftar shot dengan aksi, kamera, rentang frame dan nama berkas.

- Baca `references/KIT_NOTES.md`, `references/LESSONS.md`, palet dan contact sheet di `references/refs/`. Contoh Garrett Morgan di `references/STORY_AND_SHOTS.md` hanya acuan. Enam blok `shots/*.js` menggunakan satu kit kota Amerika 1920-an.
- Untuk cerita lain tentukan dulu ciri lokasi, periode, palet, pakaian dan properti yang dibutuhkan. Coba satu still pembuktian. Ganti bentuk, papan, kostum dan kendaraan yang tidak sesuai; jangan sekadar mengganti teks narator. Bila perlu, buat varian `kit/kit_cerita.html` di project dan gunakan sebagai argumen ketiga `merge.py`. Jangan mengedit skill terpasang. Jangan menjanjikan set yang belum dibuat.
- Bedakan tinggi, jarak dan arah kamera (`B0`, `F0`, `PIT`, `CAM0`, `SHIFT0`) antarscene. Di kit jalan, hindari x < −9,4. Tempatkan orang dengan `atF(xFraction, depth)`. Gunakan `actor`, `walker`, `modelT`, `carriage` bila sesuai. Periksa tumpukan karakter 2D dari kamera, bukan hanya jarak dunia. Kuda dalam profil, kamera rendah. Beri jarak berhenti 0,5–1 m. Ikuti aksi; bila diam lebih dari satu detik, pertimbangkan push-in atau potong.
- Pertahankan penanda `// ================= SHOT:`, `SHOT_LEN` dan `function shotAt(t)`. Tulis gerak sebagai fungsi waktu deterministik. Jangan gunakan random saat menggambar frame. Terapkan `sunify(root)` pada karakter baru dan `v.view(camera)` pada kendaraan tiap frame. Jangan menjalankan kode lampiran yang belum diperiksa. Three.js r128 tersedia lokal di `vendor/`.

Untuk lingkungan baru, mulai dari tiga lapisan: siluet jauh, area aksi dan objek depan. Tetapkan satu ukuran acuan, misalnya tinggi manusia. Uji kamera dan jalur karakter dengan bentuk sederhana sebelum membuat properti detail. Gunakan ulang geometri dan material untuk elemen berulang. Periksa awal, tengah dan akhir shot untuk tabrakan, objek melayang dan teks tertutup. Jangan mewariskan identitas kota, papan atau kostum contoh ke lokasi lain.

## 2. Project dan rekaman

Ganti `cerita-baru` di setiap blok dengan slug project yang sama (huruf kecil, angka dan tanda hubung). Tiap blok dapat dijalankan di shell baru. Untuk melanjutkan project lama, lewati pembuatan folder. Jangan menimpa hasil atau mengulang instalasi.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
K="$HOME/workspace/custom-skills/threejs_story_short"
Q="$P/projects/cerita-baru"
mkdir "$Q"
cp -R "$K/template/." "$Q/"
cd "$Q"
mkdir -p assets work previews exports
```

Gunakan rekaman pengguna tanpa mengubah file asli. Bila belum tersedia, minta rekaman atau berikan naskah siap rekam. Untuk ElevenLabs manual cukup berikan naskah bersih tanpa label. Jangan mengirim data atau menggunakan layanan berbayar tanpa izin. Musik opsional hanya dari berkas yang disediakan atau pustaka lokal yang diizinkan. Jangan unduh musik. Tanpa musik gunakan `-`.

Salin rekaman ke `assets/voice.wav` atau gunakan nama dan ekstensi aslinya di semua tahap. Tidak perlu konversi MP3. Jika sudah ada timestamp valid `[[kata, awal, akhir], ...]` dalam detik, gunakan langsung. Jika tidak, gunakan model multilingual lokal. Ganti `id` sesuai bahasa narasi. Setelah selesai, tutup Whisper sebelum render.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
"$P/python-venv/bin/python" scripts/transcribe.py assets/voice.wav "$P/models/faster-whisper-tiny" assets/words.json id
ffprobe -v error -show_entries format=duration -of csv=p=0 assets/voice.wav
```

Whisper menerima PCM mono 16 kHz dari FFmpeg. Jika tidak ada ucapan, periksa rekaman sebelum membuat caption. Jangan mengarang timestamp.

## 3. Sinkronisasi dan preview

Gunakan Chrome non-root dengan sandbox. Hanya bila container Linux terisolasi mewajibkan root, semua kode dan aset lokal sudah ditinjau dan kebijakan platform mengizinkan, beri awalan `MUSE_THREE_TRUSTED_ROOT=1` pada satu perintah render. Ini menonaktifkan sandbox Chrome. Jangan aktifkan global atau di CORE.

Periksa ejaan, nama dan timing terhadap rekaman. Hitung batas **kumulatif** dalam frame. Mulai 0, bulatkan awal kalimat berikut ke frame terdekat. Batas akhir = pembulatan ke atas durasi rekaman × FPS, termasuk jeda. Durasi shot = selisih batas dibagi FPS. Jangan membuang jeda antarkalimat. Bila adegan asli lebih pendek, atur `timeScale = SHOT_LEN / durasi_target` agar gerak selesai tanpa frame beku.

Jalankan `scripts/timeline.py` dengan Python CORE dari root project. Indeks dimulai dari 1. Sebutkan kata pembuka shot kedua dan seterusnya. Contoh khusus naskah 83 kata “Semua Berhenti”:

```bash
py="$P/python-venv/bin/python"
"$py" scripts/timeline.py assets/words.json assets/voice.wav work/timeline.json 12 27 44 60 74 --script naskah.txt --fps 24
```

Bila raw Whisper menggabungkan beberapa kata, gunakan raw sebagai input, tambahkan `--align assets/aligned.json` dan simpan timeline provisional terpisah. Hanya kapitalisasi, tanda baca dan pemisahan token identik yang didukung. Batas internal proporsional panjang kata adalah estimasi, ditandai di `estimatedWordIndices`. Periksa terhadap audio sebelum menyimpan words.json final. Bila kata berbeda, hilang atau overlap, koreksi manual, jangan menebak. Gunakan berkas baru setiap revisi.

Tulis `work/s01.js` berdasarkan satu blok terdekat di `shots/`. Ulangi untuk s02 dan seterusnya. Gunakan nama HTML dan still baru setiap revisi. Contoh waktu berikut untuk shot berdurasi 4,9 detik.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
"$P/python-venv/bin/python" scripts/merge.py work/s01.js work/s01.html
bash scripts/render.sh still work/s01.html 0.3 previews/s01_awal.jpg
bash scripts/render.sh still work/s01.html 4.6 previews/s01_akhir.jpg
```

Bila generator menghasilkan JS, arahkan hanya isi satu blok ke stdout dan pipe ke `"$P/python-venv/bin/python" scripts/merge.py - work/s01-r02.html` dengan `set -o pipefail`. Mode ini membuat JS dan HTML baru secara eksklusif. Jangan menulis ke path lama atau memakai redireksi timpa. Gunakan mode biasa untuk JS yang sudah ada.

Untuk shot berkesinambungan, daftarkan node setelah dibuat, misalnya `window.__actors = {anak:kid.g, mobil:V.car.g, kereta:V.wag.g}`. Sesuaikan nama dan objek tiap project. Gunakan ID sama untuk objek yang sama. Jangan masukkan koordinat manual. Jalankan sebelum render penuh pada HTML final sesuai urutan, misalnya:

```bash
bash scripts/render.sh continuity work/cuts.json work/s01.html work/s02.html
```

Chrome membaca posisi dunia saat `shotAt(SHOT_LEN)` dan `shotAt(0)`. Selisih di atas 0,01 unit atau ID hilang memerlukan tinjauan. Tanpa ID bersama pemeriksaan gagal. Untuk lompatan waktu disengaja, pisahkan rangkaian dan dokumentasikan. Ini batas ideal, bukan frame terakhir yang disandikan. Periksa arah, kecepatan, fase langkah dan objek tertutup pada frame ekspor. Pastikan aksi pemicu terlihat sebelum respons: misalnya kedua kaki aman, tangan polisi selesai turun, baru kendaraan bergerak. Periksa wajah, papan, tepi layar, arah pandang dan posisi kendaraan. Still belum memuat caption. Tinjau juga frame tengah pada perubahan pose atau kamera. Lakukan benchmark satu detik pada shot representatif. Jangan gabungkan benchmark dengan hasil produksi.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
time bash scripts/render.sh shot work/s01.html work/benchmark.mp4 1
```

## 4. Render berurutan

Catat seconds dan renderFPS dari log JSON tiap shot. Dalam profile, startupMs mencakup fingerprint dan pembukaan halaman. evaluateMs sudah termasuk drawCaptureMs (WebGL dan JPEG). pipeMs mengukur tulis ke FFmpeg, encoderCloseMs hanya penutupan, verifyMs pemeriksaan output. Jangan menjumlahkan waktu bertumpuk. Hitung FPS gabungan dari jumlah frame baru dibagi jumlah detik render baru. Cache ikut berubah saat browser atau versi Node berubah. Sertakan template/vendor/LICENSE.txt dari Three.js r128 serta lisensi font ketika membagikan source.

Satu Chrome SwiftShader, satu shot, satu encoder. Jangan paralel dengan Whisper, build atau render lain. Metrik VM opsional, hanya untuk laporan. Mulai tanpa ambang RAM, swap, CPU atau disk. Jangan menunggu atau menghentikan proses berdasarkan metrik tersebut.

Default `WIDTH=720 FPS=24`. Lebar valid: 360, 540, 720 atau 1080, tinggi otomatis 16:9 vertikal. Maksimum 30 fps. Jangan ubah spesifikasi final tanpa izin. Ganti durasi dan timeScale contoh dengan perhitungan project, gunakan profil yang sama untuk semua shot.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
bash scripts/render.sh shot work/s01.html work/s01.mp4 4.875
bash scripts/render.sh shot work/s02.html work/s02.mp4 7.583333
```

Jalankan lagi perintah yang sama untuk memeriksa fingerprint, format, jumlah frame dan decode sebelum melewati checkpoint. Catat hash berkas serta mtime sebelum dan setelah pemakaian ulang. Jika proses terputus, jangan gunakan berkas .part sebagai hasil lengkap. Jika sumber, kecepatan, format atau jumlah frame berubah, arsipkan MP4 lama sebelum render ulang. Perubahan blok JS memerlukan merge ulang ke HTML baru. Simpan hasil dan waktu tiap shot di `project.json`.

## 5. Caption dan perakitan

Gunakan Archivo Black lokal. ASS memakai koordinat 1080×1920 yang diskalakan otomatis, 1–3 kata per grup dan sorotan kuning. Untuk menaikkan caption saat close-up, tambahkan argumen seperti `"7.0-9.2,24.85-28.2"` ke `captions.py`. Bila merevisi, arsipkan `assets/captions.ass` sebelumnya. Gunakan daftar eksplisit s01, s02, dst. Sesuaikan jumlah shot. Untuk musik milik pengguna, ganti `-` dengan path berkas. Gunakan nama final baru untuk tiap versi.

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
"$P/python-venv/bin/python" scripts/captions.py assets/words.json assets/captions.ass
bash scripts/assemble.sh assets/voice.wav - exports/final_v01.mp4 work/s01.mp4 work/s02.mp4 work/s03.mp4 work/s04.mp4 work/s05.mp4 work/s06.mp4
```

Setelah assembly, ulangi perintah timeline dengan input identik, nama JSON baru dan tambahan `--video exports/final_v01.mp4`. Periksa JPG di sebelah JSON. Urutan `reviewFrames` meliputi frame awal dan akhir tiap shot tanpa duplikasi. Untuk shot satu frame hanya satu sampel. Bandingkan caption dengan audio dan periksa kaki, tangan, arah serta transisi. Jumlah frame dan FPS yang benar tidak membuktikan kontinuitas visual.

Jika durasi kurang, sesuaikan shot terakhir dan render ulang. Jangan memotong suara. Target campuran −14 LUFS, true peak ≤ −1,5 dBTP. Assembly mengukur campuran, menormalisasi dua tahap, lalu memeriksa AAC akhir. Tinjau <nama>.mp4.qa.json untuk freeze dan layar hitam. Jika QA gagal, simpan laporannya dan gunakan nama revisi baru. Sisakan ruang untuk WAV stereo float 48 kHz sementara (sekitar 23 MB per menit).

## 6. QA dan penyerahan

```bash
set -euo pipefail
source "$HOME/workspace/production-video/config/production.env"
cd "$P/projects/cerita-baru"
V=exports/final_v01.mp4
ffprobe -v error -show_streams -show_format -of json "$V"
ffmpeg -hide_banner -nostats -threads 1 -i "$V" -filter_complex ebur128=peak=true -f null - 2>&1 | grep -E '^\s+(I|Peak):' | tail -2
ffmpeg -v error -n -threads 1 -i "$V" -vf 'fps=2,scale=180:320,tile=5x5' previews/v01_%02d.jpg
```

Periksa pergantian shot, sinkronisasi kata dan audio sampai akhir, caption tidak menutup wajah, framing, H.264 BT.709, AAC stereo 48 kHz, frame dan durasi. `assemble.sh` melakukan decode penuh sebelum menyerahkan file. Salin MP4 lolos QA, contact sheet dan laporan termasuk parameter, waktu render, sumber dan atribusi ke `~/workspace/your_files/<slug>/`. Simpan project editable di folder produksi. Jangan memublikasikan hasil tanpa izin.
