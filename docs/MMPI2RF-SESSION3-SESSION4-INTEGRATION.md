# Rancangan Integrasi Sesi 3 dan Sesi 4

Status: rancangan teknis; belum mengaktifkan administrasi MMPI-2-RF.

## Keputusan produk
- Sesi 1 tetap: DERS-16, LEC-5, PCL-5.
- Sesi 2 tetap: ACEs, Pola Asuh, Bullying, ECR-12.
- Sesi 3 menjadi area administrasi MMPI-2-RF melalui materi dan sistem resmi yang berizin. Sebelum hak penggunaan digital, versi Bahasa Indonesia yang sah, dan spesifikasi vendor terverifikasi, tampilkan status Belum tersedia — menunggu materi dan izin resmi. Jangan tampilkan butir contoh, tiruan, item hasil AI, kunci, norma, skor, atau interpretasi buatan.
- Sesi 4 menjadi Kondisi Terkini, check-in deskriptif yang dapat diulang pada tanggal berbeda. Instrumen ini bukan alat diagnosis dan tidak menghasilkan skor psikometrik atau kategori klinis.

## Batas MMPI-2-RF
MMPI-2-RF merupakan instrumen 338 butir berhak cipta. Semua skala MMPI-2-RF juga dilindungi hak cipta. Penerbit mensyaratkan kualifikasi Level C untuk pembelian materi MMPI. Penerbit juga menyatakan bahwa interpretive report bukan laporan psikologis mandiri dan harus ditafsirkan oleh profesional yang berkualifikasi dalam konteks data lain.

1. Jangan menyalin atau menyusun ulang 338 butir, kunci, skala, cut-off, norma, maupun narasi interpretasi ke repository.
2. Jangan membangun algoritme skoring independen dari manual/kunci berhak cipta atau menggunakan AI untuk merekonstruksinya.
3. Jika kelak tersedia lisensi digital, integrasikan hanya melalui API/SDK/vendor resmi atau alur unggah hasil resmi yang memang diizinkan kontrak.
4. Simpan hanya metadata administrasi dan hasil resmi minimum yang diizinkan, bukan item mentah, kecuali kontrak secara eksplisit mengizinkan penyimpanan tersebut.
5. Pastikan versi bahasa Indonesia merupakan terjemahan/adaptasi yang diterbitkan atau disetujui pemegang hak; antarmuka Bahasa Indonesia tidak membuat terjemahan item menjadi valid.
6. Jangan menganggap norma AS sebagai norma populasi Indonesia. Catat populasi normatif, bahasa, versi, dan batas interpretasi pada laporan.

## Desain alur Sesi 3
Status administrasi: not_available, ready, in_progress, submitted, reviewed.
Metadata minimum: clientId, sessionKey=sesi3, instrumentCode=MMPI-2-RF, instrumentVersion, languageVersion, publisher/provider, authorizationReference, administrationChannel, administeredAt, administeredBy, completionStatus, officialReportReference, reviewedAt, reviewedBy, reviewNotes.
Jangan simpan item/response mentah atau skor turunan sebelum hak penyimpanan, spesifikasi resmi, dan mekanisme keamanan vendor diverifikasi. Sesi 3 tidak boleh dianggap selesai hanya karena tombol ditekan; status selesai harus berasal dari konfirmasi sistem resmi dan ditinjau sesuai prosedur profesional.

## Desain Sesi 4 — Kondisi Terkini
Check-in berulang dengan rentang waktu eksplisit (misalnya sejak 7 hari terakhir). Pertanyaan bersifat terbuka/deskriptif dan tidak meniru butir MMPI atau instrumen berlisensi.
Domain yang dapat ditanyakan:
1. Keluhan atau perubahan yang paling terasa saat ini.
2. Waktu mulai, pola/frekuensi, dan perubahan sejak pertemuan sebelumnya.
3. Dampak pada tidur, makan, energi, konsentrasi, aktivitas, pekerjaan/sekolah, dan relasi.
4. Stresor atau kejadian penting terbaru.
5. Strategi yang sudah dicoba dan respons yang dirasakan.
6. Dukungan yang tersedia dan kebutuhan bantuan saat ini.
7. Pertanyaan keselamatan langsung yang ditangani dengan protokol layanan, bukan disimpulkan otomatis oleh AI.
Format jawaban: teks singkat, pilihan deskriptif yang tidak diberi bobot skor, dan catatan konselor. Hindari total skor, cut-off, label gangguan, dan klaim validitas psikometrik. Jika nantinya ingin memakai instrumen baku, pilih alat yang memiliki izin, adaptasi Bahasa Indonesia, bukti validitas untuk populasi sasaran, serta pedoman skoring yang sah.
Setiap check-in menjadi catatan terpisah dengan entryId, clientId, sessionKey=sesi4, recordedAt, timeWindow, responses, counselorReview, reviewedAt, dan reviewedBy. Jangan menimpa check-in terdahulu.

## Pemisahan data dan keamanan
- Pisahkan sesi3 dan sesi4 dari submission asesmen lama; jangan campur dengan answers instrumen yang saat ini dihitung oleh computeScores().
- Gunakan endpoint terautentikasi konselor untuk membaca/meninjau metadata MMPI resmi dan catatan Sesi 4. Akses klien hanya ke formulir check-in yang sedang diizinkan.
- Terapkan validasi skema sisi server, batas panjang input, autentikasi/otorisasi per clientId, audit akses/perubahan, dan enkripsi saat transit serta penyimpanan sesuai kemampuan platform.
- Persetujuan harus menyebut tujuan, data yang disimpan, pihak/vendor pemroses, kemungkinan transfer lintas negara, masa retensi, dan pilihan untuk tidak mengikuti pemrosesan AI.
- Jangan kirim data Sesi 3 atau Sesi 4 ke Gemini secara default. AI tidak boleh menilai validitas MMPI, menghitung skala, menyimpulkan diagnosis/risiko, atau mengisi data yang tidak diberikan.
- Ringkasan AI untuk Sesi 4, jika kelak diaktifkan, harus opsional, menggunakan data minimum, diberi label draf, memisahkan laporan klien dari observasi konselor, dan memerlukan persetujuan serta tinjauan manusia.

## Rencana implementasi bertahap
1. Tahap A: ubah katalog sesi dan UI menjadi Sesi 3 — MMPI-2-RF (belum tersedia) dan Sesi 4 — Kondisi Terkini; jangan membuka item MMPI. Tambahkan model catatan Sesi 4 terpisah.
2. Tahap B: implementasikan API, validasi, audit, dan UI check-in Sesi 4; lakukan pengujian akses lintas klien, retensi, dan ekspor.
3. Tahap C: verifikasi dokumen lisensi, izin administrasi digital, adaptasi Bahasa Indonesia, kualifikasi pengguna, kontrak vendor, dan spesifikasi API sebelum mengaktifkan Sesi 3.
4. Tahap D: validasi klinis dan keamanan end-to-end dengan data sintetis saja; uji tidak ada kebocoran antarklien, tidak ada skoring lokal MMPI, dan semua laporan resmi memiliki jejak sumber serta tinjauan profesional.

## Kriteria penerimaan
- Sesi 3 tidak menyediakan butir atau skoring MMPI ketika izin belum diverifikasi.
- Sesi 4 dapat diisi lebih dari sekali dan setiap entri tetap terpisah.
- Hasil Sesi 4 diberi label deskriptif/non-diagnostik.
- Sesi 3/4 tidak mengubah hasil Sesi 1/2 atau skor instrumen yang sudah ada.
- Semua akses dan perubahan catatan klinis diaudit.
- Tidak ada data klien nyata yang digunakan untuk pengujian.