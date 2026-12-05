# Asesmen Klinis & Dukungan Intervensi (3 Sesi Bertahap)

Aplikasi web dan *mobile wrapper* (*glassmorphism* Putih & *Cornflower Blue* `#6495ED`) untuk administrasi kuesioner psikologis bertahap dalam 3 sesi, penguncian sesi berdasarkan identitas dan kode klien (`clientId`), autentikasi konselor berbasis **User, Password, dan PIN** di Cloudflare Worker + KV, generator *share link* klien (salin tautan & kirim WhatsApp), skoring otomatis, draf catatan observasi klinis standar APA, serta ekspor PDF A4.

## Struktur File
- `index.html`: Antarmuka portal klien 3 sesi, lembar persetujuan (*informed consent*), layar pengisian butir soal, dashboard konselor ber-autentikasi (form login User/Password/PIN, kontrol izin sesi, serta *share link* klien), dan tata letak cetak PDF A4.
- `app.js`: Logika sinkronisasi server (`/api/login`, `/api/client-session`, `/api/allow-session`), autentikasi User/Password/PIN, generator dan penyalinan/pengiriman *share link* klien (`?client=...&session=...`), penguncian sesi otomatis, kalkulasi skor, deteksi *red flags*, generator draf catatan observasi klinis format APA, dan pengendali cetak PDF.
- `worker.js`: Backend Cloudflare Worker untuk autentikasi konselor berbasis token HMAC-SHA256 (`User`, `Password`, `PIN`), penyimpanan status klien dan hasil submit di Cloudflare KV (`ASESMEN_KV`), serta penyajian aset statis *frontend*.
- `instruments.js`: Bank butir pertanyaan dan fungsi skoring terstandar untuk seluruh instrumen Sesi 1, Sesi 2, dan Sesi 3.
- `README.md`: Dokumentasi arsitektur, konfigurasi Cloudflare Worker & KV, serta panduan penggunaan.

## Pembagian 3 Sesi Kuesioner
1. **Sesi 1 — Trauma & Regulasi**
   - `DERS-16` (*Difficulties in Emotion Regulation Scale – 16*)
   - `LEC-5` (*Life Events Checklist for DSM-5*)
   - `PCL-5` (*PTSD Checklist for DSM-5* beserta pemetaan klaster B, C, D, dan E)
2. **Sesi 2 — Perkembangan & Relasi**
   - `ACEs` (*Adverse Childhood Experiences*)
   - `Persepsi Pola Asuh (Ibu & Ayah)` (Dimensi Kehangatan, Penolakan/Kritik, Kontrol Berlebih)
   - `Skrining Riwayat Perundungan (Bullying)` (5 dimensi + 4 pertanyaan kontekstual)
   - `ECR-12` (*Experiences in Close Relationships – 12*)
3. **Sesi 3 — Kondisi Terkini**
   - `WHO-5` (*Well-Being Index*)
   - `PHQ-9` (*Patient Health Questionnaire-9*, termasuk pemantauan Item 9)
   - `GAD-7` (*Generalized Anxiety Disorder-7*)
   - `DASS-21` (*Depression Anxiety Stress Scales-21*)

## Konfigurasi Cloudflare Worker & KV
1. Buat KV Namespace bernama `ASESMEN_KV` di dashboard Cloudflare (**Compute & AI -> Workers & Pages -> KV**).
2. Pada pengaturan Worker, tambahkan binding KV dengan nama variabel `ASESMEN_KV` yang mengarah ke namespace tersebut.
3. Pada **Settings -> Variables and Secrets**, Anda dapat mengatur *Secret* `COUNSELOR_USERNAME`, `COUNSELOR_PASSWORD`, `COUNSELOR_PIN`, dan `TOKEN_SECRET` (atau menggunakan nilai bawaan yang sudah dikonfigurasi di `worker.js`), lalu klik **Save / Deploy**.

## Panduan Penggunaan
1. **Portal Klien & Link Klien**: Klien dapat membuka aplikasi langsung atau melalui tautan khusus (`?client=CLI-XXXXX&session=sesi1`). Secara bawaan hanya **Sesi 1** yang terbuka; setelah **Nama Lengkap** dikunci pada sesi aktif, sesi lain terkunci.
2. **Dashboard Konselor**: Masuk menggunakan **User**, **Password**, dan **PIN** yang diverifikasi ke `/api/login` untuk:
   - Membuat/mengatur ID Klien, menyalin tautan klien, atau mengirim tautan via WhatsApp.
   - Mengizinkan klien lanjut ke **Sesi 1**, **Sesi 2**, atau **Sesi 3** melalui `/api/allow-session`.
   - Meninjau rekap skor, peringatan risiko klinis, mengedit draf **Catatan Observasi Klinis (Format APA)**, dan mencetak/menyimpan PDF.
