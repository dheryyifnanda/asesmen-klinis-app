# Asesmen Klinis & Dukungan Intervensi (3 Sesi Bertahap)

Aplikasi web dan mobile wrapper (*glassmorphism* Putih & *Cornflower Blue* `#6495ED`) untuk administrasi kuesioner psikologis bertahap dalam 3 sesi, penguncian alur sesi berdasarkan identitas klien, skoring otomatis, penyusunan draf catatan observasi klinis standar APA, serta ekspor PDF resmi.

## Struktur File
- `index.html`: Antarmuka portal klien 3 sesi, lembar persetujuan (*informed consent*), layar pengisian butir soal, dashboard konselor ber-PIN, dan tata letak cetak PDF A4.
- `instruments.js`: Bank butir pertanyaan dan fungsi skoring terstandar untuk seluruh instrumen Sesi 1, Sesi 2, dan Sesi 3.
- `app.js`: Logika penguncian sesi otomatis per nama lengkap klien, kalkulasi skor, deteksi indikator risiko (*red flags*), generator draf catatan observasi klinis format APA, dan pengendali cetak PDF.
- `README.md`: Dokumentasi struktur dan panduan penggunaan.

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

## Alur Penggunaan & Penguncian Sesi
1. **Portal Klien**: Secara bawaan hanya **Sesi 1** yang terbuka untuk diisi, sementara **Sesi 2** dan **Sesi 3** terkunci.
2. **Kunci Nama Lengkap**: Setelah klien memasukkan **Nama Lengkap** dan memulai sesi yang diizinkan, aplikasi mencatat identitas klien dan mengunci sesi lainnya.
3. **Kontrol Konselor**: Masuk ke **Dashboard Konselor** (PIN bawaan `1234`, dapat diubah pada baris pertama `app.js`) untuk:
   - Mengizinkan klien melanjutkan ke **Sesi 2** atau **Sesi 3** (sekaligus mengunci sesi lainnya).
   - Meninjau skor otomatis, peringatan risiko klinis, dan rekomendasi arah intervensi.
   - Mengedit draf **Catatan Observasi Klinis (Format APA)** yang terisi otomatis.
   - Mencetak atau menyimpan laporan PDF melalui tombol **Cetak / Simpan PDF Klinis**.
