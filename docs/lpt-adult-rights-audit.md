# Audit hak penggunaan dan rancangan integrasi LPT-Adult

Tanggal audit: 15 Desember 2026  
Repositori: `dheryyifnanda/asesmen-klinis-app`  
Ruang lingkup: populasi dewasa (18+), seluruh domain luka psikologis dan trauma.

## Keputusan arsitektur

Perluas Sesi 25 yang sudah ada. Jangan membuat sesi trauma baru dan jangan menyalin instrumen Sesi 1, 3, 18, atau 20.

Instrumen yang sudah ada dan dipakai ulang melalui data sesi:
- Sesi 1: DERS-16, LEC-5, PCL-5.
- Sesi 3: WHODAS 2.0.
- Sesi 18: eksplorasi mekanisme pertahanan diri.
- Sesi 20: DKA-24 (eksplorasi duka dan kehilangan).
- Sesi 25: ACE-IQ adaptasi Indonesia, MACE-52 terjemahan kerja, CECA.Q adaptasi kerja, TAT examiner record, SSCT examiner review, SCT eksploratif, dan narasi tematik.

Tambahan yang dibuat:
- LPT-36: formulir orisinal aplikasi, 36 butir dalam 18 domain, usia 18+, referensi waktu 30 hari.
- LPT-36 belum tervalidasi psikometrik; tidak mempunyai norma, cut-off, diagnosis, skor total, atau kategori keparahan. Distribusi respons dan respons per domain hanya bahan diskusi klinis.

## Matriks audit hak

| Instrumen | Status dari repositori / sumber | Tindakan |
|---|---|---|
| LEC-5 dan PCL-5 | Sudah terpasang di Sesi 1; hak dan versi yang sudah dipakai harus tetap mengikuti sumber resmi VA | Gunakan data yang ada; jangan gandakan |
| DERS-16 | Sudah terpasang di Sesi 1; status hak harus merujuk pemegang hak/versi | Gunakan data yang ada; jangan gandakan |
| WHODAS 2.0 | WHO menyatakan instrumen berada di domain publik dalam ketentuan tertentu; penggunaan elektronik/reproduksi dapat memerlukan lisensi WHO | Verifikasi lisensi untuk sistem elektronik sebelum distribusi luas |
| ACE-IQ adaptasi Indonesia | Kode Sesi 25 menyebut adaptasi Rahapsari, Puri, & Putri (2021) dan CC BY-SA 4.0 | Verifikasi artikel sumber, versi, atribusi, dan pemenuhan ShareAlike sebelum reproduksi/adaptasi lebih lanjut |
| MACE-52 | Repositori menyebut terjemahan kerja yang belum dicocokkan dengan suplemen sumber S2 dan belum divalidasi | Jangan klaim sebagai versi Indonesia resmi/tervalidasi; jangan aktifkan scoring Rasch, severity, atau cut-off |
| CECA.Q | Repositori menyebut adaptasi kerja dari PDF yang diberikan; kepemilikan PDF tidak membuktikan hak reproduksi | Tahan reproduksi/penyebaran digital sampai izin pemegang hak dan hak adaptasi tertulis dikonfirmasi |
| TAT | Kartu stimulus resmi adalah materi berhak cipta dan bukan bagian dari kode aplikasi | Jangan mengunggah, menyematkan, atau menggandakan kartu tanpa izin; catatan pemeriksa terpisah tidak menggantikan lisensi kartu |
| SSCT/Sacks | Butir dan materi skoring harus ditelusuri ke pemegang hak/edisi yang dipakai | Tahan reproduksi/penyebaran digital sampai izin tertulis dan versi sumber diverifikasi |
| ITQ | International Trauma Consortium menyatakan domain publik; versi final terdiri atas 12 butir gejala dan 6 butir gangguan fungsi | Kandidat, tetapi jangan membuat terjemahan Indonesia sendiri dan mengklaim versi resmi; konfirmasi versi bahasa yang disetujui kepada pengembang |
| CTQ-SF, DES-II, PG-13-R, CD-RISC, IES-R, MIDS | Hak dan syarat versi/terjemahan/digital perlu diverifikasi per instrumen dan pemegang hak | Jangan menyalin butir ke aplikasi sebelum izin dan versi bahasa diverifikasi |

## Ketentuan sumber

- WHO WHODAS: https://www.who.int/classifications/international-classification-of-functioning-disability-and-health/who-disability-assessment-schedule
- WHO permissions: https://www.who.int/about/policies/publishing/permissions
- WHO copyright: https://www.who.int/about/policies/publishing/copyright
- ITQ resmi: https://www.traumameasuresglobal.com/ptsd
- Mapi Research Trust untuk pemeriksaan katalog dan lisensi: https://www.mapi-trust.org/questionnaires/questionnaires-distribute

## Gate sebelum penggunaan rutin

1. Verifikasi versi bahasa dan sumber untuk setiap instrumen standar.
2. Simpan izin tertulis, lisensi, tanggal, ruang lingkup penggunaan, dan versi instrumen di registri.
3. Tahan materi dengan status hak belum jelas dari distribusi klien sampai izin selesai.
4. Lakukan telaah ahli dan wawancara kognitif LPT-36.
5. Lakukan pilot terkontrol, analisis item, reliabilitas, validitas konstruk, dan invariansi yang relevan sebelum menyebutnya tervalidasi.
6. Aktifkan pemeriksaan distress, opsi tidak menjawab, jeda, penghentian, dan tindak lanjut keselamatan.
7. Konselor meninjau hasil; sistem tidak menghasilkan diagnosis otomatis.

## Keselamatan dan privasi

- Tidak meminta rincian kejadian traumatis yang tidak diperlukan.
- Butir sensitif dapat dilewati secara individual.
- Respons klinis hanya disimpan pada jalur data klinis aplikasi yang sudah ada.
- LPT-36 tidak dimasukkan ke allowlist AI eksternal.
- Hasil harus dibaca bersama wawancara, observasi, konteks, dan preferensi klien.
