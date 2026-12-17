# Audit repositori Asesmen Klinis — 17 Desember 2026

## Ringkasan

Audit ini dilakukan terhadap repositori `dheryyifnanda/asesmen-klinis-app`, branch `main`, pada snapshot `6fd0db156f97e262d8ff9293d935670a8114c084` (16 Desember 2026). Pemetaan struktur menemukan 264 file terlacak. Pemeriksaan mendalam difokuskan pada workflow GitHub Actions, konfigurasi Cloudflare Worker, kebijakan AI, modul Sesi Menggambar, kontrol privasi, dan pengujian terkait. Ini bukan klaim bahwa setiap baris dari seluruh 264 file telah diuji secara manual.

## Temuan prioritas

### P0 — Deployment GitHub Actions gagal

Workflow `Repository validation` menjalankan seluruh pemeriksaan validasi dan job `validate` berhasil pada run 49845284820. Pemeriksaan yang berhasil mencakup sintaks JavaScript, regression tests, synthetic provider validation, 317 referensi DOM, 7 aset lokal, dan 28 rute API.

Job deploy pada run yang sama gagal di langkah verifikasi akses Cloudflare. Respons API menunjukkan kode 9109 (`Unauthorized to access requested resource`) saat token mencoba mengakses account yang dikonfigurasi. Deployment dan smoke test produksi sesudahnya dilewati.

Workflow deploy terpisah (run 49845284890) juga gagal dengan Wrangler error 10000 pada operasi Worker `asesmen-klinis-app`. Secret token ada, tetapi kredensial itu tidak memiliki akses/izin efektif yang dibutuhkan untuk deployment pada account tersebut.

**Perbaikan pada branch audit:**
- ID account Cloudflare yang telah diverifikasi ditetapkan langsung pada job deploy utama. Dengan demikian, GitHub Actions tidak lagi bergantung pada secret kedua `CLOUDFLARE_ACCOUNT_ID` yang dapat kosong atau tidak sinkron.
- Workflow deploy sekunder diubah menjadi manual-only; deployment otomatis setelah validasi hanya dimiliki job deploy pada `.github/workflows/main.yml`. Ini menghindari dua workflow yang bersaing pada setiap push.
- Wrangler pada workflow manual dipatok ke versi `4.171.0`, sama dengan versi yang dipakai job deploy utama.

**Masih memerlukan tindakan pemilik:** secret repository GitHub `CLOUDFLARE_API_TOKEN` harus diganti dengan token Cloudflare yang aktif, memiliki akses ke account produksi yang benar, dan izin Workers Scripts Write yang diperlukan untuk upload/deploy. Nilai secret tidak dapat dibaca atau diperbarui melalui koneksi GitHub yang tersedia di audit ini. Jangan menaruh token di source code, issue, atau chat. Sampai token valid, deployment belum dapat diselesaikan dan belum boleh dinyatakan berhasil.

### P1 — Dokumen proyek tidak sinkron dengan aplikasi

- README menyatakan rilis 1.43, sedangkan validasi repositori mengunci Worker, frontend, dan Android pada versi 1.44.
- README memiliki klaim yang saling bertentangan tentang boleh/tidaknya data kesehatan klien dikirim ke Copilot.
- README menyebut Gemini dapat digunakan untuk inferensi klinis dan menyebut konfigurasi provider klinis aktif, padahal kebijakan Worker mengecualikan Gemini dan konfigurasi produksi menonaktifkan provider eksternal.
- Bagian Sesi Menggambar README masih menggambarkan susunan lama tiga provider (Llama Vision/Anthropic/OpenAI), tidak sesuai dengan implementasi sekarang.

**Perbaikan pada branch audit:** README diselaraskan ke versi 1.44, kebijakan Copilot umum diperjelas (tidak mengirim data klien), dan alur gambar ditulis sesuai pemisahan Qwen visual-only serta OpenAI text-only. Klaim aktivasi klinis yang tidak didukung kode dihapus/diperbaiki.

### P1 — Nama flag persetujuan Cloudflare tidak konsisten

Endpoint status klinis membaca `AI_CLOUDFLARE_CLINICAL_APPROVED`, sedangkan konfigurasi Worker dan pemeriksaan runtime menggunakan `AI_CLINICAL_CLOUDFLARE_APPROVED`. Akibatnya, endpoint status dapat melaporkan provider tertahan walaupun flag kanonis sudah disetujui. Perbedaan nama ini diperbaiki pada `worker.js` di branch audit dan ditambahkan regression test agar tidak kembali.

### P1 — Jalur AI klinis belum terpasang/diaktifkan sepenuhnya

- Konfigurasi produksi mempertahankan `AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED=false`.
- Persetujuan/lisensi Qwen, validasi model dan persetujuan Cloudflare, serta persetujuan dan validasi OpenAI pada Sesi Menggambar masih false. API karena itu melaporkan pemrosesan otomatis tidak tersedia dan menolak AI consent yang meminta pemrosesan otomatis.
- Implementasi Sesi Menggambar sudah memisahkan tugas: Qwen menerima gambar untuk deskripsi visual dan transkripsi tulisan; OpenAI menerima teks deskripsi Qwen serta jawaban yang disanitasi, tanpa gambar asli.
- Adapter OpenAI klinis terpisah tersedia sebagai kandidat, tetapi belum terhubung ke router Worker produksi; status router menyatakan `integrationImplemented:false`.

Status tersebut bukan alasan untuk membuka flag secara paksa. Sebelum pengaktifan, pemilik perlu memverifikasi DPA/ketentuan pemrosesan, lokasi data, retensi, subprosesor, lisensi model, pemberitahuan, serta persetujuan spesifik klien. Gemini tetap dikecualikan dari inferensi klinis sesuai kebijakan proyek saat ini.

### P2 — Kontrol yang tampak telah tersedia

- Konfigurasi Worker menunjukkan aset statis, penyimpanan KV, R2 foto, Durable Object untuk lock, binding Workers AI dan jadwal Cron telah terpasang pada deployment aktif.
- Modul gambar membatasi penerbitan tautan ke konselor, review foto/hasil ke psikolog, dan penggunaan tautan satu kali; hasil baru dapat masuk laporan terintegrasi setelah persetujuan psikolog.
- Validasi unggahan memeriksa tipe dan isi berkas, termasuk penolakan foto terpotong/spoofed.
- `.assetsignore` mengecualikan file server, tes, konfigurasi, dan dokumentasi internal dari static assets publik.

Temuan di atas membuktikan konfigurasi dan pengujian kode yang diperiksa, bukan pengujian klinis atau validasi semua skenario UI pada perangkat nyata.

## Status produksi yang diverifikasi

Worker `asesmen-klinis-app` masih terdaftar pada Cloudflare dan deployment aktif terakhir yang terlihat dibuat 16 Desember 2026 pukul 20:13 WIB. Domain produksi terhubung. Deployment ini lebih lama daripada commit GitHub terbaru yang diperiksa, sehingga kode terbaru belum boleh dianggap sudah terpasang di produksi. Percobaan membuka endpoint versi produksi melalui pemeriksa web tidak berhasil; verifikasi versi produksi akan diulang oleh smoke test setelah kredensial deploy valid.

## Berkas yang diubah pada branch audit

1. `README.md` — menyelaraskan versi dan pernyataan AI/privasi.
2. `.github/workflows/main.yml` — menghapus dependensi terhadap secret account ID kedua yang tidak diperlukan dan memperjelas pesan ketika token tidak memiliki akses ke account.
3. `.github/workflows/deploy-cloudflare.yml` — menjadikannya workflow manual-only dan mematok versi Wrangler.
4. `worker.js` — menyamakan pembacaan flag persetujuan Cloudflare dengan nama kanonis.
5. `tests/clinical-ai-routing.test.js` — menambahkan regression test untuk mencegah perbedaan nama flag.
6. `docs/AUDIT-REPOSITORI-2026-12-17.md` — laporan temuan dan tindak lanjut.

## Verifikasi lanjutan yang belum selesai

- Menjalankan GitHub Actions pada branch/PR setelah perubahan.
- Memperbarui secret `CLOUDFLARE_API_TOKEN` di GitHub dengan token berizin benar; menjalankan ulang deployment dan smoke test domain/API/aset.
- Menguji alur end-to-end klien → unggah tiga foto → penyimpanan R2/KV → daftar hasil psikolog → review dan approval → laporan terintegrasi.
- Melakukan uji perangkat Android/WebView/PWA setelah deployment.
- Mengintegrasikan OpenAI klinis ke router hanya setelah gerbang persetujuan dan tata kelola diselesaikan.

Tidak ada API key, token, identitas klien, atau data asesmen yang dicatat dalam laporan ini.
