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

## Status pengisian aplikasi saat audit — 11 Desember 2026

Pengisian sesi utama saat ini hanya dibuka untuk Sesi 4 melalui tautan yang diterbitkan konselor dan token khusus yang dibatasi ke klien/sesi. Sesi 4 berisi 25 butir check-in eksploratif buatan aplikasi; hasil bersifat deskriptif, bukan diagnosis atau skala terstandar. Setelah selesai, tautan menjadi read-only: pengisian ulang dan penerbitan tautan baru untuk sesi yang sama ditolak agar jawaban sebelumnya tidak tertimpa. Pengulangan asesmen memerlukan mekanisme attempt/version terpisah.

Sesi 1–3 serta Sesi 5–12 yang ada di katalog tetap nonaktif untuk pengisian klien. Sesi tambahan yang tampil di katalog adalah rencana/metadata, bukan otomatis formulir siap pakai. K1 dan K2 berjalan pada alur HIV/Psikososial HIV yang terpisah; K1 memakai gerbang cakupan petugas manusia dan masa tautan 24 jam, sedangkan K2 memakai masa tautan 7 hari. Pengaktifan K1/K2 tidak membuka instrumen pihak ketiga atau sesi klinis legacy.

Alur asesmen klinis dua sesi tetap dijeda. Arsip hasil lama masih dapat ditinjau oleh pemeriksa yang berwenang. Keberhasilan CI dan smoke test produksi untuk domain, aset, serta batas autentikasi API tidak boleh diperlakukan sebagai bukti bahwa seluruh proses pengisian klien di produksi telah diuji secara end-to-end. Tes integrasi Worker dengan KV sintetis memeriksa alur teknis secara terisolasi; verifikasi produksi terautentikasi tetap perlu dilakukan sebelum menyatakan semua skenario produksi tervalidasi.

## Kriteria selesai untuk tiap instrumen
## Kriteria selesai untuk tiap instrumen

Untuk instrumen pihak ketiga, catatan bukti harus menyebutkan pemegang hak/penerbit, versi/bahasa, izin digital/terjemahan, biaya/atribusi/distribusi, skoring, validasi, keselamatan, pemeriksa, dan hasil uji. Untuk instrumen karya asli K1/K2, catat deklarasi pencipta, riwayat versi, tujuan/populasi, dasar rubrik skoring, uji pemahaman butir, evaluasi validitas/reliabilitas sesuai tujuan, pengamanan data, protokol keselamatan, pemeriksa yang bertanggung jawab, dan hasil uji unit serta end-to-end. Klaim kepengarangan tidak boleh disamakan dengan validasi psikometrik atau persetujuan peluncuran.

## Referensi pemeriksaan awal

- MSPSS: halaman pengembang Gregory Zimet, yang menyatakan penggunaan gratis dengan sitasi: https://gzimet.wixsite.com/mspss
- CDC-Kaiser ACE: CDC, informasi instrumen asli ACE Study: https://www.cdc.gov/violenceprevention/aces/about.html
- C-SSRS: Columbia Lighthouse Project, sumber resmi dan ketentuan instrumen: https://cssrs.columbia.edu/
- WHODAS 2.0: WHO, halaman instrumen dan proses izin: https://www.who.int/standards/classifications/international-classification-of-functioning-disability-and-health/who-disability-assessment-schedule

Catatan: referensi ini merupakan titik awal verifikasi. Keputusan aktivasi harus didasarkan pada ketentuan primer yang berlaku saat implementasi dan bukti yang disimpan dalam register proyek.


## 8. Pemulihan alur K1/K2 dan pembatasan instrumen lain

K1 — ODHIV dan K2 — Masyarakat dipulihkan sebagai dua kuesioner internal orisinal yang terpisah. Ketersediaannya tidak membuka endpoint asesmen klinis dua sesi, sesi legacy, atau instrumen pihak ketiga.

- Endpoint `/api/hiv-psychosocial/*` hanya menerima K1 dan K2. Instrumen lain tetap ditolak oleh allowlist sisi server.
- K2 diterbitkan konselor melalui tautan tujuh hari, token tersimpan sebagai hash, klaim perangkat pertama, persetujuan responden, simpan/lanjutkan draf, validasi dan skoring server, penguncian jawaban selesai, serta tinjauan pemeriksa.
- K1 diterbitkan konselor melalui tautan 24 jam. Server mewajibkan pengakuan eksplisit bahwa petugas terlatih tersedia selama pengisian, dapat melakukan tindak lanjut langsung, dan prosedur rujukan/eskalasi telah siap. Setiap tautan K1 mencatat versi protokol, waktu konfirmasi, dan akun penerbit. Tautan K1 lama yang tidak memiliki metadata protokol baru ditolak.
- Respons q19e positif ditandai pada skoring server sejak draf pertama yang memuat respons itu. Sistem menulis notifikasi prioritas generik untuk dashboard konselor dan mengirim Web Push apabila kanal serta kredensial notifikasi tersedia. Pesan layar kunci tidak mengungkap jawaban atau status kesehatan. Notifikasi bukan pengganti pengawasan petugas, kontak langsung, asesmen keselamatan, atau rujukan.
- K1 harus diisi hanya ketika petugas yang ditunjuk benar-benar tersedia untuk tindak lanjut segera. Respons positif perlu diklarifikasi langsung oleh manusia pada hari yang sama; jika petugas/prosedur tidak tersedia, jangan terbitkan tautan K1 dan jangan memulai pengisian.
- Halaman dan endpoint asesmen klinis dua sesi tetap dijeda; arsip hasil lama tetap dapat ditinjau oleh pemeriksa yang berwenang.
- Sesi 5–12 dan katalog legacy tetap nonaktif. Instrumen pihak ketiga yang belum memiliki bukti hak digital/terjemahan, validasi, skoring, persetujuan, dan keselamatan tidak diaktifkan.
- Endpoint Jurnaling Klien, penyimpanan jurnal, sinyal keselamatan jurnal, Rekam Klinis, dokumentasi klinis, dan arsip hasil tidak dihapus atau diubah oleh pemulihan ini.

## 9. Permintaan aktivasi ulang K1 dan K2 — 10–11 Desember 2026

Pemilik aplikasi meminta aktivasi kembali untuk dua kuesioner HIV/psikososial yang telah ada:
- **K1 — ODHIV:** 21 item, meliputi status/kondisi HIV, informasi pengobatan, pengalaman seksual, stigma, distres, serta pikiran menyakiti diri/mengakhiri hidup pada butir q19e.
- **K2 — Masyarakat:** 24 butir tentang pengetahuan HIV, literasi ARV, stigma terhadap ODHIV, dan sikap terhadap komunitas LGBTQ+.

Pada 11 Desember 2026, pemilik aplikasi menyatakan bahwa seluruh butir dan rubrik skoring K1/K2 disusun sendiri dari awal dan tidak mengadaptasi instrumen pihak lain. Catatan ini merupakan deklarasi kepengarangan pemilik; bukan bukti validitas, reliabilitas, kelayakan klinis, norma populasi, atau kemampuan mendiagnosis. Keduanya hanya boleh dipakai sebagai alat pengumpulan informasi internal dan ringkasan deskriptif; keputusan profesional tetap berada pada pemeriksa manusia.

**Status peluncuran K2:** aktif terbatas melalui tautan baru dari dashboard konselor. Tautan berlaku tujuh hari, dikunci ke perangkat pertama, memerlukan persetujuan responden, dan menyimpan jawaban serta skoring di server untuk tinjauan pemeriksa.

**Status peluncuran K1:** aktif dengan pengaman penerbitan. Tautan baru hanya dapat diterbitkan setelah konselor mengonfirmasi petugas terlatih dan prosedur tindak lanjut langsung tersedia; tautan berlaku 24 jam. Persetujuan responden K1 memiliki versi khusus yang menjelaskan pengumpulan data sensitif dan keterbatasan kuesioner. Respons q19e positif menghasilkan flag keselamatan pada server dan notifikasi prioritas generik kepada konselor. Petugas tetap wajib menghubungi dan menilai responden secara langsung; notifikasi otomatis tidak boleh dianggap sebagai asesmen atau pengganti layanan darurat.

**Status asesmen klinis dua sesi, sesi legacy, dan instrumen pihak ketiga:** tetap nonaktif sampai setiap instrumen disetujui dan lulus pemeriksaan hak penggunaan, bahasa, skoring, perlindungan data, persetujuan, serta keselamatan yang relevan. Keberadaan kode, skema, skor lama, atau consent form sebelumnya tidak mengaktifkannya secara otomatis.
