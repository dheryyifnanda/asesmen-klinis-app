# Kebijakan Sementara Penggunaan Instrumen — Asesmen Klinis

Tanggal penetapan: 10 Desember 2026  
Status: disetujui sebagai kebijakan operasional sementara.

## Keputusan operasional

Instrumen hanya boleh diaktifkan setelah hak penggunaan untuk konteks aplikasi digital, versi Bahasa Indonesia, skoring, populasi sasaran, dan keselamatan klinis telah diverifikasi. Klaim "gratis", "nonkomersial", "domain publik", atau ketersediaan PDF tidak dengan sendirinya membuktikan hak untuk menyalin butir ke aplikasi, menerjemahkan, menyimpan jawaban, menghitung skor, atau mendistribusikan tautan pengisian.

**Hasil audit saat kebijakan ditetapkan: belum ada instrumen tambahan dari kandidat yang ditinjau yang dapat dinyatakan siap diaktifkan.** Karena itu tidak ada instrumen baru yang diaktifkan dalam perubahan ini. Status ini bukan kegagalan implementasi; ini adalah fail-closed yang disengaja sampai bukti cukup.

## Matriks kandidat penggunaan sementara

| Kandidat | Temuan yang tersedia | Keputusan sekarang | Syarat sebelum aktivasi |
|---|---|---|---|
| MSPSS 12 butir | Pengembang menyatakan MSPSS asli dapat digunakan gratis dengan sitasi. Halaman pengembang mencantumkan beberapa terjemahan, tetapi tidak membuktikan bahwa terjemahan Bahasa Indonesia yang dipilih untuk aplikasi ini telah diotorisasi atau divalidasi untuk populasi sasaran. | **Bersyarat — belum aktif** | Pastikan versi Bahasa Indonesia yang digunakan memiliki sumber dan otorisasi penerjemah yang jelas; dokumentasikan validasi lokal, sitasi, skoring, dan populasi sasaran. Jangan mengubah versi asli secara mandiri. |
| CDC-Kaiser ACE | CDC menyatakan Family Health History dan Health Appraisal questionnaires yang digunakan dalam studi CDC-Kaiser ACE asli tidak memiliki hak cipta dan tidak dikenai biaya. Ini bukan pernyataan bahwa setiap formulir ACE 10-butir atau semua adaptasi/terjemahan ACE bebas hak; bentuk dan sumber yang digunakan harus dicocokkan. | **Bersyarat — belum aktif sebagai instrumen baru** | Cocokkan setiap butir dan format secara persis dengan formulir CDC-Kaiser yang dimaksud; dokumentasikan sumber/versi. Jika memakai terjemahan atau adaptasi Indonesia, verifikasi hak dan validasinya secara terpisah. |
| C-SSRS | Sumber sekunder/organisasi layanan menggambarkan akses gratis untuk konteks komunitas/layanan kesehatan tertentu; versi, ketentuan pemakaian, terjemahan, dan protokol yang tepat belum ditetapkan untuk aplikasi ini. | **Menunggu verifikasi — nonaktif** | Konfirmasi langsung dari sumber resmi Columbia untuk versi spesifik, hak digital, versi Bahasa Indonesia, alur respons positif, pelatihan pemeriksa, dan protokol eskalasi. |
| WHODAS 2.0 | Akses instrumen dapat tersedia setelah registrasi; integrasi ke rekam elektronik/sistem pengumpulan data digital dapat memerlukan proses lisensi. Terjemahan dan perubahan isi memiliki ketentuan tersendiri. | **Menunggu lisensi/konfirmasi — nonaktif** | Dapatkan jawaban tertulis WHO untuk integrasi aplikasi dan versi Bahasa Indonesia; patuhi registrasi, atribusi, dan batas modifikasi. |

## Aturan pengaktifan

1. **Jangan mengganti instrumen yang belum berizin dengan instrumen lain secara otomatis.** Penggantian harus mempertahankan konstruk, tujuan, populasi, dan interpretasi yang tepat; tidak boleh menganggap dua skala saling setara.
2. **Jangan mengaktifkan kandidat bersyarat** hanya karena ada pernyataan gratis/nonkomersial. Status baru berubah setelah seluruh syarat pada matriks memiliki bukti tertulis atau sumber primer yang berlaku untuk konteks penggunaan ini.
3. **Sesi 1–4 masih tercantum dalam skema/kode lama, tetapi tidak otomatis tersedia untuk pengisian.** Endpoint asesmen klinis dua sesi tetap ditahan; instrumen pihak ketiga di sesi legacy hanya dapat diaktifkan satu per satu setelah bukti hak, versi bahasa, skoring, dan keselamatan terpenuhi. Ketersediaan sesi tidak mengaktifkan seluruh instrumen di dalamnya.
4. Sesi 5–12 dan katalog legacy tetap nonaktif. PAI tidak boleh ditambahkan kembali tanpa keputusan baru dari pemilik aplikasi.
5. Instrumen yang telah lolos hak tetap belum boleh diluncurkan sebelum skoring deterministik, data hilang, versi/locale, allowlist sisi server, keamanan data, persetujuan klien, dan alur keselamatan diuji.
6. Skor adalah informasi asesmen, bukan diagnosis otomatis. Pemicu keselamatan harus ditindaklanjuti pemeriksa manusia yang kompeten; psikolog klinis/psikiater mitra memegang keputusan profesional dan persetujuan laporan final.
7. Tidak boleh mengirim data identitas, jawaban, atau catatan klinis ke provider AI umum. Setiap pemrosesan AI klinis tetap tunduk pada persetujuan, minimisasi data, dan gate teknis yang terpisah.

## Status pengisian aplikasi saat audit

Pengisian kuesioner klien dijeda secara global pada aplikasi saat ini. Fungsi `showQuestionnairesDisabled()` di `app.js` menampilkan pemberitahuan penonaktifan; Worker menolak endpoint legacy dengan HTTP 410 dan menolak penyimpanan jawaban dari klien. Sesi 1–4 masih ada dalam skema lama, tetapi tidak sedang tersedia untuk pengisian. Perubahan kebijakan instrumen tambahan ini tidak membuka kembali endpoint atau tautan klien.

## Kriteria selesai untuk tiap instrumen

Untuk instrumen pihak ketiga, catatan bukti harus menyebutkan pemegang hak/penerbit, versi/bahasa, izin digital/terjemahan, biaya/atribusi/distribusi, skoring, validasi, keselamatan, pemeriksa, dan hasil uji. Untuk instrumen karya asli K1/K2, catat deklarasi pencipta, riwayat versi, tujuan/populasi, dasar rubrik skoring, uji pemahaman butir, evaluasi validitas/reliabilitas sesuai tujuan, pengamanan data, protokol keselamatan, pemeriksa yang bertanggung jawab, dan hasil uji unit serta end-to-end. Klaim kepengarangan tidak boleh disamakan dengan validasi psikometrik atau persetujuan peluncuran.

## Referensi pemeriksaan awal

- MSPSS: halaman pengembang Gregory Zimet, yang menyatakan penggunaan gratis dengan sitasi: https://gzimet.wixsite.com/mspss
- CDC-Kaiser ACE: CDC, informasi instrumen asli ACE Study: https://www.cdc.gov/violenceprevention/aces/about.html
- C-SSRS: Columbia Lighthouse Project, sumber resmi dan ketentuan instrumen: https://cssrs.columbia.edu/
- WHODAS 2.0: WHO, halaman instrumen dan proses izin: https://www.who.int/standards/classifications/international-classification-of-functioning-disability-and-health/who-disability-assessment-schedule

Catatan: referensi ini merupakan titik awal verifikasi. Keputusan aktivasi harus didasarkan pada ketentuan primer yang berlaku saat implementasi dan bukti yang disimpan dalam register proyek.


## 8. Penahanan per instrumen dan pemulihan terbatas

Penonaktifan sebelumnya menutup seluruh alur. Setelah konfirmasi kepengarangan K1/K2, pemulihan dilakukan secara selektif: K2 dibuka untuk penggunaan terbatas; K1 tetap ditahan karena memuat item q19e yang memerlukan protokol tindak lanjut manusia. Asesmen klinis dua sesi, jalur legacy, dan instrumen pihak ketiga yang belum disetujui tetap fail-closed.

- Endpoint /api/clinical-assessment* tetap mengembalikan HTTP 410 untuk intake baru. Pada /api/hiv-psychosocial*, hanya instrumen K2 yang diizinkan; permintaan K1 atau instrumen lain ditolak HTTP 410.
- Halaman assessment.html tetap berupa pemberitahuan jeda. Halaman hiv-assessment.html dan skrip klien dipulihkan untuk K2; K1 tetap ditolak oleh allowlist server, bukan oleh penutupan seluruh modul.
- Endpoint arsip hasil (GET /results) dan tinjauan pemeriksa (POST /review) tetap tersedia agar catatan historis tidak dihapus dan pemeriksa tetap dapat meninjau hasil lama.
- Payload sesi legacy dan asesmen klinis dua sesi tetap ditolak. K2 hanya menerima jawaban yang lolos validasi sisi server, persetujuan versi yang tepat, token tautan, dan penguncian perangkat.
- Endpoint Jurnaling Klien, penyimpanan jurnal, sinyal keselamatan jurnal, Rekam Klinis, dan dokumentasi klinis tidak diubah oleh gerbang ini.
- Penonaktifan tidak menghapus data KV, hasil historis, atau tautan lama. Tautan lama tidak dapat digunakan untuk membuat pengisian baru.

Aktivasi instrumen lain tetap membutuhkan bukti terdokumentasi dan allowlist sisi server. Keberadaan kode, skema, skoring, hasil lama, atau consent form terdahulu bukan persetujuan otomatis untuk mengaktifkan fitur.

## 9. Permintaan aktivasi ulang K1 dan K2 — 10 Desember 2026

Pemilik aplikasi pada 10 Desember 2026 meminta aktivasi kembali hanya untuk dua kuesioner HIV/psikososial yang sudah ada:
- **K1 — ODHIV:** 21 item, memuat status/kondisi HIV, informasi pengobatan, pengalaman seksual, stigma, distres, serta butir tentang pikiran menyakiti diri/mengakhiri hidup.
- **K2 — Masyarakat:** 24 butir tentang pengetahuan HIV, literasi ARV, stigma terhadap ODHIV, dan sikap terhadap komunitas LGBTQ+.

Permintaan pemilik tersebut dicatat sebagai persetujuan arah pekerjaan, tetapi belum merupakan bukti bahwa seluruh prasyarat operasional telah terpenuhi. K1 dan K2 saat ini merupakan kuesioner internal dengan rubrik skoring operasional; keduanya **tidak boleh dipresentasikan sebagai instrumen psikometrik tervalidasi, alat diagnosis, norma populasi, atau penentu risiko klinis**. Nilai dan kategori yang sudah ada hanya boleh dipakai sebagai ringkasan deskriptif setelah peluncuran disetujui.

Sebelum endpoint penerbitan tautan dan pengisian dibuka, audit harus mencatat dan menguji setidaknya:
1. **Asal-usul K1/K2:** pada 11 Desember 2026, pemilik aplikasi menyatakan bahwa seluruh butir pertanyaan dan rubrik skoring K1 serta K2 disusun sendiri dari awal dan tidak mengadaptasi instrumen pihak lain. Catatan ini merupakan deklarasi pencipta dari pemilik; dokumentasikan nama/versi pencipta, tanggal revisi, dan tujuan penggunaan. Jika kelak ditemukan materi pihak ketiga yang disisipkan, tinjau materi itu secara terpisah. Tetapkan pula populasi sasaran, rentang usia, dan persetujuan penggunaan.
2. Naskah persetujuan terpisah untuk K1 dan K2 yang menjelaskan jenis data yang dikumpulkan, tujuan, keterkaitan jawaban dengan ID Klien, pihak yang dapat mengakses, pilihan berhenti, serta alur tindak lanjut. K2 **bukan anonim** selama jawaban tetap terhubung ke ID Klien.
3. Pembatasan akses, retensi/penghapusan, audit akses, pengamanan tautan dan perangkat, dan pemisahan data K2 masyarakat dari identitas klien bila anonimitas diperlukan.
4. Protokol K1 untuk respons q19e positif: siapa yang meninjau, seberapa cepat, bagaimana pemeriksaan langsung dan rujukan dilakukan, serta langkah ketika petugas tidak tersedia. Flag bukan asesmen risiko atau keputusan klinis final.
5. Pemeriksaan bahasa/pemahaman butir dan uji coba yang sesuai tujuan penggunaan. Sampai validitas dan reliabilitas belum dibuktikan, laporan harus terus menyatakan keterbatasan ini dan tidak menggunakan kategori sebagai norma.
6. Uji end-to-end untuk penerbitan tautan, klaim satu perangkat, persetujuan, simpan draf, submit lengkap, skoring server, tinjauan pemeriksa, serta pencabutan/masa berlaku tautan.

**Status setelah konfirmasi pencipta — 11 Desember 2026:** K1 dan K2 dicatat sebagai karya asli pemilik aplikasi berdasarkan deklarasi langsung pemilik bahwa seluruh butir dan rubrik skoring dibuat sendiri tanpa adaptasi instrumen pihak lain. Dengan demikian, persyaratan mencari izin pemegang instrumen pihak ketiga tidak berlaku untuk butir/rubrik yang dinyatakan sebagai karya asli tersebut. Status ini **tidak** membuktikan validitas, reliabilitas, kelayakan klinis, atau kesiapan operasional.

**Status peluncuran K2 — 11 Desember 2026:** K2 dibuka secara terbatas melalui tautan yang diterbitkan konselor untuk ID Klien aktif. Tautan berlaku tujuh hari, token disimpan dalam bentuk hash, klaim perangkat dikunci, jawaban divalidasi dan diskor di server, draf dapat dilanjutkan pada perangkat yang sama, jawaban lengkap dikunci setelah dikirim, dan hasil tetap memerlukan tinjauan pemeriksa. Persetujuan menyatakan secara jelas bahwa data terhubung ke ID Klien dan bukan anonim; instrumen tidak tervalidasi sebagai alat diagnosis/norma populasi. Tidak ada QR yang diaktifkan kembali.\n\n**Status peluncuran K1:** tetap HTTP 410 sampai protokol tindak lanjut manusia untuk q19e positif ditetapkan, termasuk penanggung jawab, waktu respons, asesmen langsung, rujukan, dan prosedur ketika petugas tidak tersedia. K1 tetap berstatus sesi aktif di dashboard, tetapi belum dapat diterbitkan atau diisi.\n\n**Status asesmen klinis dua sesi dan instrumen pihak ketiga:** tetap ditahan secara terpisah sampai pemeriksaan hak, bahasa, skoring, persetujuan, dan keselamatan masing-masing instrumen selesai.

