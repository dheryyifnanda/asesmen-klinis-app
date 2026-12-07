# Asesmen Klinis & Dukungan Intervensi (4 Sesi Bertahap)

Aplikasi web dan *mobile wrapper* dengan portal klien bergaya *glassmorphism* Putih & *Cornflower Blue* `#6495ED`, serta dashboard konselor bertema Navy & Teal untuk administrasi kuesioner psikologis bertahap dalam 4 sesi, penguncian sesi berdasarkan identitas klien dan token akses acak, autentikasi konselor berbasis **User dan Password** di Cloudflare Worker + KV, generator *share link* klien bertoken (salin tautan & kirim WhatsApp), skoring otomatis, draf catatan observasi klinis standar APA, serta ekspor PDF A4.

## Struktur File
- `index.html`: Antarmuka portal klien 4 sesi, lembar persetujuan (*informed consent*), layar pengisian butir soal, dashboard konselor ber-autentikasi (form login User/Password, kontrol izin sesi, serta *share link* klien), dan tata letak cetak PDF A4.
- `app.js`: Logika sinkronisasi server (`/api/login`, `/api/client-session`, `/api/allow-session`), autentikasi User/Password, generator dan penyalinan/pengiriman *share link* klien bertoken (`?client=...&session=...#access=...`), penguncian sesi otomatis, kalkulasi skor, deteksi *red flags*, generator draf catatan observasi klinis format APA, dan pengendali cetak PDF.
- `worker.js`: Backend Cloudflare Worker untuk autentikasi konselor berbasis token HMAC-SHA256 (`User` dan `Password`), penyimpanan status klien dan hasil submit di Cloudflare KV (`ASESMEN_KV`), serta penyajian aset statis *frontend*.
- `instruments.js`: Bank butir pertanyaan dan fungsi skoring terstandar untuk instrumen Sesi 1–3 serta check-in eksploratif Sesi 4.
- `README.md`: Dokumentasi arsitektur, konfigurasi Cloudflare Worker & KV, serta panduan penggunaan.

## Pembagian 4 Sesi Kuesioner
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

4. **Sesi 4 — Check-in Kondisi Psikologis Terkini**
   - `KONDISI-TERKINI-25` (25 butir eksploratif buatan aplikasi; bukan instrumen tervalidasi, bukan alat diagnosis, dan tidak boleh ditafsirkan sebagai klasifikasi gangguan).

## Konfigurasi Cloudflare Worker & KV
1. Buat KV Namespace bernama `ASESMEN_KV` di dashboard Cloudflare (**Compute & AI -> Workers & Pages -> KV**).
2. Pada pengaturan Worker, tambahkan binding KV dengan nama variabel `ASESMEN_KV` yang mengarah ke namespace tersebut.
3. Pada **Settings -> Variables and Secrets**, wajib mengatur *Secret* `COUNSELOR_USERNAME`, `COUNSELOR_PASSWORD`, dan `TOKEN_SECRET`. Tidak ada kredensial bawaan di source code; login dinonaktifkan sampai seluruh Secret tersedia.

## Panduan Penggunaan
1. **Portal Klien & Link Klien**: Klien dapat membuka aplikasi langsung atau melalui tautan khusus bertoken (`?client=CLI-...&session=sesi1#access=...`). Secara bawaan hanya **Sesi 1** yang terbuka; setelah **Nama Lengkap** dikunci pada sesi aktif, sesi lain terkunci.
2. **Dashboard Konselor**: Masuk menggunakan **User** dan **Password** yang diverifikasi ke `/api/login` untuk:
   - Membuat/mengatur ID Klien, menyalin tautan klien, atau mengirim tautan via WhatsApp.
   - Mengizinkan klien lanjut ke **Sesi 1–4** melalui `/api/allow-session`; sesi lanjutan hanya terbuka setelah sesi sebelumnya selesai dan tersimpan.
   - Meninjau rekap skor, peringatan risiko klinis, mengedit draf **Catatan Observasi Klinis (Format APA)**, dan mencetak/menyimpan PDF.


## Keamanan Akses Klien
- Endpoint `/api/client-session` mewajibkan token berbagi klien yang valid atau token konselor. ID klien saja tidak memberikan akses.
- Tautan dibangkitkan dari dashboard konselor setelah login. Token acak 256-bit disimpan sebagai hash di KV dan ditempatkan pada URL fragment (`#access=...`) agar tidak ikut dikirim pada permintaan HTTP atau header Referer.
- Membuat tautan baru untuk klien yang sama akan mengganti token sebelumnya. Tautan lama tidak berlaku; buat dan bagikan ulang tautan dari dashboard konselor.
- Pengiriman jawaban hanya diterima untuk sesi yang sedang diizinkan oleh konselor. Percobaan login dibatasi per alamat IP selama 15 menit.
- Data KV lama tidak dihapus atau di-reset saat pembaruan ini. Tautan lama tanpa token perlu dibuat ulang dari dashboard konselor.


## Validasi Otomatis
GitHub Actions menjalankan pemeriksaan sintaks JavaScript, referensi DOM, aset lokal, rute API termasuk telekonseling, validasi sisi server untuk penyelesaian sesi, jadwal penutupan ruang telekonseling, serta inline module pada halaman undangan pada setiap push ke `main` dan setiap pull request. Deployment Production berjalan pada push ke `main` setelah validasi berhasil dan secret deployment GitHub tersedia.


Pemrosesan AI eksternal ke Google Gemini bersifat opsional dan kini mensyaratkan persetujuan khusus klien yang terpisah dari persetujuan asesmen/layanan. Status persetujuan dicatat di Dokumentasi Klinis; tanpa status setuju, Worker menolak pengiriman data ke Gemini.

## Aplikasi Android WebView dengan Perlindungan Screenshot

Direktori `android/` berisi aplikasi Android native yang membuka portal resmi `https://asesmenklinis.my.id` melalui WebView terkunci pada domain aplikasi.

Perlindungan yang diterapkan:
- `WindowManager.LayoutParams.FLAG_SECURE` dipasang saat Activity dibuat dan dipasang ulang saat aplikasi kembali aktif. Android akan memblokir screenshot, perekaman layar, dan tampilan konten pada layar eksternal yang tidak aman selama aplikasi berjalan pada perangkat yang mematuhi kebijakan Android.
- Backup cloud dan transfer perangkat dinonaktifkan; tidak ada izin penyimpanan umum.
- Hanya HTTPS dan domain aplikasi (termasuk `www`) yang dibuka di WebView. Tautan HTTPS ke domain lain dibuka di browser eksternal; HTTP dan skema lain diblokir.
- Kesalahan sertifikat TLS selalu dibatalkan. Mixed content, akses file lokal, jendela pop-up, dan cookie pihak ketiga dinonaktifkan.
- Pemilih foto sistem tetap tersedia untuk unggah foto profil. Unduhan file sengaja dinonaktifkan agar dokumen klinis tidak otomatis masuk folder Downloads atau aplikasi berbagi.

### Build APK
GitHub Actions membangun APK debug pada setiap perubahan di direktori `android/` dan menyediakan artifact selama 14 hari. Jalankan juga secara manual melalui **Actions -> Build Secure Android WebView APK -> Run workflow**.

Untuk build lokal, gunakan Android Studio dengan JDK 17, Android SDK Platform 35, dan Gradle 8.9:
```bash
cd android
gradle --no-daemon assembleDebug
```
APK debug akan berada di `android/app/build/outputs/apk/debug/app-debug.apk`.

**Catatan batas perlindungan:** `FLAG_SECURE` merupakan kontrol native Android yang jauh lebih kuat daripada JavaScript di browser, tetapi bukan jaminan mutlak pada perangkat yang di-root, sistem operasi yang dimodifikasi, kamera eksternal, atau perangkat yang tidak mematuhi kebijakan Android. Jangan gunakan aplikasi ini pada perangkat yang tidak dikelola/tepercaya untuk sesi klinis berisiko tinggi. Build saat ini adalah APK debug; distribusi resmi memerlukan signing key release yang disimpan sebagai secret GitHub dan proses rilis terkontrol.

## Telekonseling

Integrasi Cloudflare RealtimeKit menyediakan undangan klien tanpa akun permanen, kode akses sekali pakai, meeting audio/video, serta pencabutan akses. Implementasi, batasan keamanan, konfigurasi, dan kriteria pengujian tersedia di [TELEKONSELING-IMPLEMENTASI.md](./TELEKONSELING-IMPLEMENTASI.md).

## Gemini AI clinical processing

Google Gemini API is the only generative AI provider for clinical workflows. The Worker uses the `GEMINI_API_KEY` Cloudflare Secret and the `gemini-3.8-flash` GenerateContent model. Cloudflare Workers AI is not used as a fallback.

### Client consent

The client-facing session consent screen contains a separate, optional Google Gemini opt-in. It is unchecked by default and is separate from consent to complete the questionnaire. The client must check it and sign the consent screen before that session's Gemini processing is allowed. A client may decline and still complete the assessment. The signed choice is stored per session in the client record and audited without storing the raw signature image; only a SHA-256 signature hash is retained.

Counselors may also record an explicit, verified Gemini consent in the client's Clinical Documentation. The Worker accepts either the signed client-side consent for the requested session or the counselor's documented Gemini consent. A refusal recorded for a session blocks Gemini for that session even when a prior counselor-level consent exists.

### Secrets and quota

Keep `GEMINI_API_KEY` in Cloudflare Worker Secrets; never put it in frontend assets or `wrangler.toml`. Gemini API usage remains subject to the Google project's model-specific request, token, and billing quotas. The application does not bypass those limits.

## Pembatasan Gemini untuk fitur klinis

Fitur AI klinis yang mengirim data asesmen, wawancara, formulasi, rekomendasi intervensi, atau catatan klien ke Gemini Developer API dinonaktifkan di sisi Worker. Ketentuan Gemini API melarang penggunaan layanan dalam praktik klinis atau untuk memberikan saran medis. Persetujuan klien tidak mengesampingkan pembatasan penyedia. Worker menolak endpoint AI klinis sebelum membuat prompt atau melakukan panggilan jaringan; alur kuesioner dan penyimpanan rekam klinis non-AI tetap berjalan. Jangan mengaktifkan kembali fitur tersebut kecuali Google memberikan persetujuan/ketentuan tertulis yang secara eksplisit mencakup use case ini dan implementasi telah ditinjau secara hukum serta keamanan.

Gemini API dapat dipertimbangkan untuk tugas non-klinis yang terpisah tanpa data kesehatan atau identitas klien, setelah penilaian privasi dan kepatuhan. Batas kuota tidak dapat dihindari dengan berpindah model atau akun.

## Multi-AI klinis: automatic fallback dengan approval gate

Mode yang diminta adalah **automatic**, dengan Gemini sebagai kandidat utama dan OpenAI serta Anthropic Claude sebagai kandidat fallback. Ketiganya tetap *fail-closed* untuk data klinis sampai persyaratan berikut diverifikasi untuk masing-masing provider: izin penggunaan klinis tertulis/ketentuan yang berlaku untuk use case ini, perjanjian pemrosesan data yang sesuai, kelayakan wilayah dan jenis data, konfigurasi retensi/pengecualian pelatihan, kontrol keamanan, dasar pemrosesan dan persetujuan klien, serta tinjauan hukum/privasi setempat.

Saat ini Worker mengembalikan `CLINICAL_AI_PROVIDERS_NOT_APPROVED` sebelum membaca payload klinis atau membuat prompt. Tidak ada panggilan jaringan ke Gemini, OpenAI, atau Claude. Fallback tidak boleh mengirim data ke provider yang belum lolos approval gate. Jangan menganggap opsi HIPAA/ZDR sebagai bukti kepatuhan otomatis di Indonesia; verifikasi kontrak, cakupan endpoint, lokasi pemrosesan, retensi, dan hukum yang berlaku secara terpisah.

Skoring instrumen tetap deterministik dan tervalidasi, tidak dialihkan ke model generatif. AI hanya dapat menyusun draf setelah persetujuan dan validasi yang diperlukan; konselor tetap melakukan review manusia.

## Status Analisis Klinis Tanpa AI (7 Desember 2026)

- Setelah sesi kuesioner tersimpan dan ditandai selesai, Worker dapat menyusun draf enam bagian secara deterministik dari jawaban yang tersimpan di KV.
- Worker memvalidasi ulang struktur/rentang jawaban dan menghitung ulang hasil yang didukung oleh `calculateServerClinicalScores`; browser hanya mengirim ID klien dan sesi, bukan isi analisis atau skor.
- Draf mencakup hasil skoring, batasan interpretasi, evaluasi kualitas respons yang tersedia, keterbatasan triangulasi, formulasi dari catatan konselor tersimpan, dan tindak lanjut untuk ditinjau konselor.
- Data waktu respons belum disimpan terpisah per sesi, sehingga tidak digunakan untuk menyimpulkan validitas. Triangulasi otomatis lintas instrumen juga belum diklaim tersedia.
- Peringatan PHQ-9 butir 9 positif dibawa ke draf sesi berikutnya selama sesi PHQ-9 sebelumnya sudah selesai dan tervalidasi.
- Semua provider AI eksternal dan Cloudflare Workers AI tetap nonaktif untuk pemrosesan klinis. Tidak ada panggilan inferensi atau pengiriman data ke OpenAI, Anthropic, Gemini, Groq, OpenRouter, Mistral, Hugging Face, atau NVIDIA.
- Secret API provider tidak diubah dan tidak digunakan oleh fitur deterministik. Jangan menyalin nilai secret ke source code, frontend, issue, atau percakapan.
## Fondasi Multi-AI Privat

Rancangan bertahap untuk OpenAI (utama), Hugging Face self-hosted (pendamping), NVIDIA NIM self-hosted (pembanding), dan Cloudflare Workers AI (cadangan), termasuk audit gate persetujuan, jaringan privat, dan pengujian data sintetis tersedia di [docs/AI-PRIVATE-MULTI-PROVIDER-ARCHITECTURE.md](./docs/AI-PRIVATE-MULTI-PROVIDER-ARCHITECTURE.md). Dokumen ini tidak mengaktifkan inferensi klinis; seluruh provider tetap fail-closed sampai persetujuan dan verifikasi teknis selesai.
