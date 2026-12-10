# Register Kesiapan Instrumen — Sesi Tambahan 5–11

Tanggal audit: 10 Desember 2026  
Status implementasi: **metadata katalog saja; seluruh Sesi 5–12 nonaktif dan tidak dapat diterbitkan.**

Dokumen ini adalah kontrol rekayasa dan tata kelola, bukan opini hukum atau keputusan klinis. Tautan sumber dipakai untuk memulai verifikasi; pemegang hak dan pemilik instrumen tetap menjadi rujukan untuk izin final. Jangan memasukkan teks butir, kunci skoring, norma, atau materi manual ke aplikasi sebelum hak penggunaan untuk bentuk digital dan versi Bahasa Indonesia dibuktikan.

## 1. Gerbang aktivasi yang wajib dipenuhi

Setiap instrumen harus memiliki catatan terverifikasi untuk:
1. Nama resmi, versi/edisi, jumlah butir, format respons, rentang usia, periode ingatan, dan bahasa.
2. Bentuk Bahasa Indonesia yang tepat, sumber penerjemahan/adaptasi, populasi validasi, bukti validitas/reliabilitas, dan batas generalisasi.
3. Pemegang hak, izin penggunaan untuk aplikasi digital, hak menerjemahkan/mengadaptasi, batas penggunaan komersial/nonkomersial, serta bukti izin yang disimpan.
4. Algoritma skoring yang bersumber dari manual/penulis, aturan data hilang, subskala, pembalikan butir, cut-off per populasi, dan uji unit deterministik.
5. Pemicu keselamatan, pesan tindak lanjut manusia, dan jalur eskalasi/rujukan.
6. Tujuan klinis, kualifikasi pemeriksa, persetujuan klien, retest interval, serta cara menyajikan hasil sebagai skrining/temuan—not diagnosis otomatis.
7. Manifest versi di server. Worker harus memeriksa session key, instrument ID, version, locale, dan status persetujuan; kontrol UI saja tidak cukup.

**Fail-closed:** jika salah satu gerbang belum dibuktikan, jangan terbitkan link klien dan jangan menerima submission. Status aktif tidak boleh ditentukan hanya oleh flag di browser.

## 2. Temuan hak penggunaan dan bukti yang sudah ditelusuri

| Instrumen | Temuan yang didukung sumber | Implikasi sementara |
|---|---|---|
| PHQ-9 | APA menyatakan PHQ-9 berada di domain publik dan tidak memerlukan izin penggunaan. Studi UGM versi Indonesia (1.310 respons) melaporkan model dua faktor lebih sesuai daripada model satu faktor yang marginal fit. Respons kategori tertinggi untuk item 5 dan 9 menunjukkan fungsi yang kurang optimal. | Hak dasar PHQ-9 lebih longgar, tetapi tetapkan bentuk Indonesia dan format respons secara spesifik. Jangan mengubah kategori/cut-off berdasarkan temuan studi tanpa validasi dan justifikasi metodologis. Item 9 wajib memicu klarifikasi keselamatan langsung oleh manusia; bukan klasifikasi risiko otomatis. |
| MDQ | LOINC menyebut 15 pertanyaan: 13 gejala ditambah ko-kemunculan gejala dan gangguan fungsi. Skrining positif membutuhkan ≥7 gejala, ko-kemunculan, dan gangguan fungsi sedang/berat. LOINC mencatat Copyright 2002 Dr. Robert Hirschfeld dan “Used with permission”; CEBC menyebut Jones & Bartlett Learning menangani penjualan, izin, dan lisensi. | Jangan menjumlahkan semua 15 item menjadi satu skor. Konfirmasi izin digital/organisasi kepada publisher/pemegang hak (Jones & Bartlett Learning/Dr. Hirschfeld) sebelum integrasi; hasil positif tetap perlu wawancara klinis. |
| PID-5-BF Adult | NIH/FITBIR mencatat bentuk dewasa 25 butir untuk usia 18+, dan menyatakan reproduksi tanpa izin hanya untuk peneliti/klinisi yang menggunakannya pada pasien; penggunaan lain memerlukan izin. | Jumlah 25 butir terkonfirmasi. Pastikan versi Bahasa Indonesia, ruang lingkup izin digital, serta tujuan penggunaan tepat. PID-5-BF bukan 99 butir. |
| DERS-SF / DERS-18 | Studi adaptasi Indonesia pada 738 siswa SMA dan mahasiswa nonklinis membandingkan bentuk 18, 17 (tanpa item 6), dan 15 (tanpa subskala awareness). Studi melaporkan CFA yang mendukung model 17/15 item tanpa awareness; temuan tidak otomatis berlaku bagi populasi klinis. | Pastikan apakah yang dimaksud adalah bentuk DERS-SF 18 item asli atau varian 17/15 dari studi Indonesia. Jangan mengubah panjang, subskala, scoring, atau cut-off tanpa menetapkan versi dan bukti validasi yang sesuai. |
| BDI-II | Pearson menyediakan administrasi on-screen/remote dan skoring digital melalui produk Q-global/Q Local berlisensi; produk BDI-2 tercatat Qualification Level B. Kebijakan Pearson meminta proses Global Rights Licensing untuk adaptasi, reproduksi, atau penerjemahan. | Platform Pearson berlisensi bukan lisensi untuk menyalin item ke aplikasi pihak lain. Tahan sampai izin tertulis mencakup integrasi digital dan terjemahan yang tepat. Jangan menyalin butir dari PDF atau aplikasi pihak ketiga. |
| DSM-5-TR Level 1 Cross-Cutting Symptom Measure—Adult | Dokumen resmi APA menyatakan bentuk dewasa berisi 23 pertanyaan. Penggunaan elektronik/cetak tanpa izin dibatasi untuk peneliti/klinisi bagi pasien mereka; modifikasi memerlukan izin tertulis, dan permintaan izin disebut untuk penerjemahan atau integrasi pada aplikasi/EHR komersial. | Jangan mengubah teks atau menerjemahkan sebelum izin yang diperlukan diperoleh. Untuk penggunaan pada sistem elektronik milik sendiri, pastikan kasus penggunaan benar-benar sesuai ketentuan APA dan terdokumentasi. |
| PAI | PAR mencatat 344 butir, usia 18–89 tahun, Qualification Level C, serta i-Admin di PARiConnect; i-Admin memerlukan pemilik manual profesional PAI. Produk yang ditelusuri mencantumkan versi Spanyol, bukan bukti versi Bahasa Indonesia. | Sesi tetap diblokir sampai ada lisensi/akses resmi, pemeriksa berkualifikasi Level C, hak penggunaan di platform yang dipilih, manual, versi Bahasa Indonesia/norma yang sesuai, dan evaluasi 27 critical items. Rentang aplikasi yang saat ini 18–50 tahun perlu kebijakan khusus PAI yang disetujui—jangan otomatis menyalin batas aplikasi atau meluaskannya menjadi 18–89. |
| POMS-SF 30 item | Bentuk ringkas 30 item dikaitkan dengan Shacham (1983). Sumber instrumen menyebut POMS berada di bawah hak cipta/pemilik publisher; metadata NIH/FITBIR menyebut copyright APA. Pearson POMS-2 short form saat ini berisi 35 item, usia 13+, Qualification Level B dan administrasi digital melalui MHS Assessment Center. | Pilih secara eksplisit POMS-SF 30 item Shacham vs POMS-2 short 35 item. Dapatkan lisensi tertulis dari pemegang hak untuk edisi yang dipilih dan administrasi digital. Jangan mencampur butir, norma, atau skoring antar-edisi; administrasi melalui platform MHS bukan izin untuk meng-host item sendiri. |
| HCL-32 | Salinan formulir yang ditelusuri menyatakan “Reproduced by AstraZeneca with permission”; hal itu bukan izin umum bagi aplikasi pihak lain. Sumber sekunder menyebut potensi penggunaan nonkomersial, tetapi tidak membuktikan hak digital. | Status hak integrasi digital belum dikonfirmasi. Minta izin tertulis dari penerbit/pemegang hak dan pastikan versi Bahasa Indonesia serta bentuk HCL-32 yang tepat. |
| I-PANAS-SF | Bentuk 10 item dikembangkan oleh Thompson (2007). Panduan skoring yang beredar dan ditulis penulis menyatakan izin untuk peneliti akademik pada riset akademik nonkomersial. | Izin tersebut tidak membuktikan hak untuk integrasi aplikasi klinis/digital atau penggunaan rutin pada pasien. Minta otorisasi tertulis yang menyebut konteks, skala elektronik, versi bahasa, dan distribusi. |
| PANAS | Bentuk penuh terdiri dari 20 item. Materi yang ditemukan menyebut penggunaan nonkomersial dengan atribusi; komunikasi izin penulis juga menyebut perlu persetujuan penulis dan APA. Halaman hak cipta APA menyatakan permission required for measures/scales/instruments. | Jangan menyimpulkan izin untuk app/administrasi digital dari penggunaan gratis nonkomersial atau salinan PDF. Dapatkan izin dari penulis dan pemegang hak APA untuk penggunaan yang persis dimaksud. |
| MSI-BPD | FITBIR/NIH mendeskripsikan MSI-BPD sebagai 10 item ya/tidak dan menyatakan struktur formulir yang tercantum tidak memiliki hak cipta. | Ini bukti metadata formulir, bukan bukti validasi semua terjemahan. Gunakan versi dengan sumber/atribusi tepat, validasi Indonesia dan evaluasi cut-off/populasi target; tampilkan sebagai skrining saja. |
| Y-BOCS / Y-BOCS-SR | OCD Scales, Inc. menyatakan memiliki IP Y-BOCS suite termasuk turunan/self-report; digitalisasi, app/EHR, dan digital administration membutuhkan licensing agreement. Adaptasi/terjemahan memerlukan otorisasi lebih dulu. | **Blokir** hingga izin tertulis mencakup administrasi digital, integrasi aplikasi, versi self-report yang tepat, terjemahan Bahasa Indonesia, dan jumlah butir. Pastikan apakah yang diminta Y-BOCS-SR atau Y-BOCS-II-SR. |
| OCI-R | Bentuk 18 item/6 subskala telah divalidasi oleh Foa dkk. (2002). Sumber sekunder yang ditelusuri bertentangan tentang status lisensi (open vs copyrighted/permission required). | Gunakan pembacaan yang lebih ketat: status hak dianggap belum dipastikan. Jangan mereproduksi atau digitalisasi sebelum konfirmasi tertulis dari penulis/pemegang hak. |
| PQ-B | Lab Dr. Rachel Loewy menyatakan versi PQ dapat digunakan untuk riset, tujuan klinis, dan EHR selama pengguna tidak dikenakan biaya per pengisian; untuk konsultasi implementasi serta izin terjemahan/back-translation, pengguna diminta menghubungi lab. PQ-B terdiri dari 21 prompt yes/no dengan penilaian distress lanjutan untuk jawaban “yes”; panduan klinisi menyarankan distress score ≥6 untuk rujukan evaluasi lebih lanjut dalam sampel early-psychosis specialty clinics. | Ini merupakan jalur izin yang paling eksplisit di antara alternatif Sesi 11, tetapi izin terjemahan dan back-translation Bahasa Indonesia tetap harus diperoleh. Pastikan tidak ada biaya per use, versi PQ-B tepat, respons distress kondisional, dan cutoff tidak digeneralisasi di luar populasi studi. |
| CAPE-42 | Bentuk 42 item mengukur frekuensi dan distress untuk pengalaman psikotik-like. Dokumentasi CamCOPS menyebut freeware/public domain berdasarkan komunikasi pribadi 2014, bukan lisensi primer terkini. | Minta bukti atau konfirmasi dari pemegang instrumen terkait penggunaan aplikasi digital dan versi Bahasa Indonesia; pastikan format respons frekuensi/distress tidak tertukar. |
| PNI | Bentuk awal PNI 52 item diterbitkan di *Psychological Assessment* (APA). Katalog sekunder menggolongkan izin sebagai copyrighted/author permission, namun tidak menjadi keputusan hukum. | Tahan sampai hak reproduksi, terjemahan, dan administrasi digital dikonfirmasi kepada APA/penulis. NPI-16 adalah instrumen alternatif terpisah; hak NPI-16 perlu diverifikasi mandiri. |
| LSRP | Bentuk 26 item, dua subskala 16 primary/10 secondary. Sumber sekunder menyebut penggunaan akademik nonkomersial dengan atribusi, tetapi status penggunaan pada software/aplikasi klinis belum jelas. | Minta konfirmasi tertulis untuk digital/clinical use dan versi Indonesia. Jangan anggap ketentuan noncommercial research otomatis mencakup aplikasi klinis atau distribusi komersial. |
| SRP-SF | Studi Paulhus et al. versi 29 item terdiri dari empat facet: interpersonal 7, affective 7, lifestyle 7, antisocial 8; beberapa bentuk SRP lain memiliki jumlah berbeda. | Sebutkan versi/edisi secara tepat sebelum memilih instrumen. Temuan validasi SRP-SF pada sampel offender Amerika Latin tidak membuktikan versi Indonesia atau lisensi digital; izin dan adaptasi lokal tetap perlu diverifikasi. |
| SCL-90-R | Pearson mencatat 90 item, rentang usia 13+, Qualification Level B, dan administrasi melalui platform Pearson (paper, computer, online). | Administrasi pada platform Pearson tidak memberi hak menyalin item ke aplikasi ini. Minta lisensi eksplisit untuk integrasi platform, terjemahan Bahasa Indonesia, norma, dan kualifikasi pemeriksa. |
| NPI-16 | Bentuk 16 pasangan forced-choice. Sumber sekunder tidak konsisten: sebuah disertasi menyebut instrumen dilindungi hak cipta dan mengarahkan permintaan ke Daniel Ames, sedangkan PsyToolkit menyatakan dapat memakai skala terbitan dengan atribusi. | Terapkan pembacaan ketat dan minta izin/konfirmasi tertulis kepada penulis/publisher untuk reproduksi dan penggunaan digital; jangan menganggapnya bebas hanya dari satu salinan online, dan jangan pinjam izin PNI. |

| BRUMS | Brunel Mood Scale merupakan 24 descriptor dengan enam subskala dan empat descriptor per subskala; bentuk standar menggunakan respons lima tingkat dan instruksi "saat ini". Sumber informasi BRUMS menyatakan skala diturunkan dari POMS. | Halaman deskriptif tidak memberi lisensi reproduksi item. Dapatkan izin pemegang hak untuk item, aplikasi digital, dan terjemahan; tetapkan instruksi periode respons dan bukti validasi Bahasa Indonesia sebelum skoring. |
| TEMPS-A Short 39 | Bentuk 39 item dikembangkan dari 110-item TEMPS-A dan memiliki validasi bentuk Inggris pada sampel 510 peserta. Studi Jepang pada 320 pasien psikiatri dan 61 dewasa umum menemukan model 39-item poor fit dan mengusulkan bentuk 18-item. | Bentuk 39-item bukan versi universal lintas bahasa. Pastikan terjemahan Bahasa Indonesia, norma, struktur subskala, dan hak digital; jangan mengasumsikan validitasnya dari bentuk Inggris atau menukar 39 dengan 18 item tanpa versi dan persetujuan yang tepat. |
| PQ-B, SRP-SF | PQ-B memiliki ketentuan penggunaan yang dijelaskan terpisah di atas. SRP-SF 29 item Paulhus et al. (2016) telah diidentifikasi sebagai empat facet, tetapi hak digital dan versi Indonesia belum terbukti. | PQ-B tetap mensyaratkan izin terjemahan dan tidak ada biaya per-use; SRP-SF tetap menunggu identifikasi versi, hak digital, serta validasi Indonesia. |
| PDQ-4 | Situs resmi PDQ-4 menyatakan 99 pertanyaan True/False dan follow-up severity screen. Situs menyediakan test online personal use, tetapi tidak menjelaskan secara memadai izin untuk re-hosting, integrasi aplikasi klinis, terjemahan, atau penggunaan organisasi. | 99 butir terkonfirmasi; hak reproduksi/digital dan versi Indonesia tetap belum dibuktikan. Jangan menganggap “personal use” sebagai izin aplikasi klinis/digital. |

### Sumber primer yang ditelusuri

- APA — PHQ assessment and access: https://www.apa.org/depression-guideline/assessment
- Marvianto & Kusrohmaniah — studi struktur respons PHQ-9 Indonesia (1.310 respons; model dua faktor dan fungsi kategori item 5/9): https://doi.org/10.15408/jp3i.v14i2.46525
- Studi DERS-SF Indonesia — sampel 738 pelajar/mahasiswa, perbandingan bentuk 18/17/15 item: https://pmc.ncbi.nlm.nih.gov/articles/PMC11000630/
- NIH/FITBIR — PID-5-BF Adult: https://fitbir.nih.gov/dictionary/publicData/dataStructureAction!lightboxView.ajax?dataStructureName=PID5BF&publicArea=true
- LOINC — MDQ structure, three-part positive-screen rule, copyright and “used with permission”: https://loinc.org/85102-2/panel
- California Evidence-Based Clearinghouse — MDQ publisher and permission contact (Jones & Bartlett Learning): https://www.cebc4cw.org/measurement-tools/the-mood-disorder-questionnaire/
- Pearson — BDI-2 product, digital administration and Qualification Level B: https://www.pearsonassessments.com/store/usassessments/en/p/beck-depression-inventory-ii/100000159
- Pearson — Global Permission Granting: https://www.pearson.com/en-us/global-permission-granting.html
- APA — DSM-5-TR Level 1 Adult and rights terms: https://www.psychiatry.org/getmedia/e0b4b299-95b3-407b-b8c2-caa871ca218d/APA-DSM5TR-Level1MeasureAdult.pdf
- PAR — PAI product, administration, age range, 344 items, Level C and i-Admin manual requirement: https://www.parinc.com/products/PAI
- Pearson — POMS-2 short forms, 35 items, age range, Qualification Level B and licensed MHS platform: https://www.pearsonassessments.com/en-us/Store/Professional-Assessments/Personality-%2526-Biopsychosocial/Profile-of-Mood-States-Second-Edition/p/P100100000
- POMS 30-item short form (Shacham 1983) and copyright/publisher note: https://www.med.upenn.edu/cbti/assets/user-content/documents/Sleep_Instruments_book_3_.pdf
- Pearson POMS-2 official product (35-item short forms, Qualification Level B, age 13+, MHS digital platform): https://www.pearsonassessments.com/en-us/Store/Professional-Assessments/Personality-%2526-Biopsychosocial/Profile-of-Mood-States-Second-Edition/p/P100100000
- BRUMS description and structure (24 descriptors, six subscales, five-point response): https://www.moodprofiling.com/about.php
- TEMPS-A short 39-item English validation study (n=510): https://pubmed.ncbi.nlm.nih.gov/15780675/
- Japanese TEMPS-A 39-item fit study (39-item model poor fit; 18-item alternative proposed): https://pubmed.ncbi.nlm.nih.gov/27601911/
- UCSF Loewy Lab — PQ versions permitted for clinical/research/EHR use if no per-use charge; translation/back-translation permission contact: https://loewylab.ucsf.edu/prodromal-questionnaire-pq
- PQ-B clinician instructions — conditional distress scoring, cutoff context and non-diagnostic use: https://modules.easacommunity.org/module2/story_content/external_files/Prodromal-Questionnaire-Brief-PQB-Instructions.pdf
- PsyToolkit — NPI-16 use/citation page (one interpretation of permitted use): https://us.psytoolkit.org/survey-library/narcism-npi16.html
- Dissertation appendix noting NPI-16 copyright and author contact (conflicting secondary evidence): https://etd.ohiolink.edu/acprod/odb_etd/ws/send_file/send?accession=xavier1491776051176087&disposition=inline
- SRP-SF 29-item four-facet form (Paulhus et al. version, 2025 validation study): https://pmc.ncbi.nlm.nih.gov/articles/PMC12815807/
- HCL-32 form copy with “Reproduced by AstraZeneca with permission” notice: https://www.psychiatrycentre.co.uk/wp-content/uploads/2022/12/The-London-Psychiatry-Centre-HCL-32.pdf
- OCD Scales, Inc. — Y-BOCS suite rights and digital/app licensing terms: https://ocdscales.com/
- Pearson — SCL-90-R age range, 90 items, Qualification Level B and platform administration: https://www.pearsonassessments.com/store/en/usd/p/100000645.html
- NIH/FITBIR — MSI-BPD form structure (10 yes/no items; form structure listed as not copyrighted): https://fitbir.nih.gov/dictionary/publicData/dataStructureAction%21view.action?dataStructureName=MSIBPD&publicArea=true&style.key=FITBIR-style
- APA — copyright/permissions: measures, scales and instruments require permission: https://www.apa.org/about/contact/copyright
- Thompson — I-PANAS-SF development paper: https://doi.org/10.1177/0022022106297301
- Thompson — author scoring guide with limited academic noncommercial research permission: https://www.nelp.ca/s/I-PANAS-SF-ScoringGuide-abnr.pdf
- PANAS/PANAS-X noncommercial permission information (PhenX protocol): https://www.phenxtoolkit.org/protocols/view/180501?origin=search
- PANAS author permission correspondence reproduced in a dissertation (not a substitute for current written authorization): https://etd.auburn.edu/bitstream/handle/10415/1171/Wilson_Kacey_4.pdf?isAllowed=y&sequence=1
- CamCOPS — CAPE-42 freeware/public-domain claim based on 2014 personal communication: https://camcops.readthedocs.io/en/latest/tasks/cape.html
- APA original PNI 52-item article: https://doi.org/10.1037/a0016530
- PubMed — OCI-R original validation, 18 items and six subscales: https://pubmed.ncbi.nlm.nih.gov/12501574/
- Official PDQ-4 site — 99 true/false questions and severity follow-up: https://www.pdq4.com/
- OCD Scales, Inc. — Y-BOCS suite IP, app/EHR/digitalization licensing and translation restrictions: https://ocdscales.com/
- Pearson — SCL-90-R item count, age range, Qualification Level B and platform administration: https://www.pearsonassessments.com/store/en/usd/p/100000645.html
- NIH/FITBIR — MSI-BPD 10-item form and “not copyrighted” metadata: https://fitbir.nih.gov/dictionary/publicData/dataStructureAction%21view.action?dataStructureName=MSIBPD&publicArea=true&style.key=FITBIR-style
- APA — copyright permission policy for measures, scales and instruments: https://www.apa.org/about/contact/copyright
- Thompson — I-PANAS-SF development paper: https://doi.org/10.1177/0022022106297301
- Thompson — I-PANAS-SF scoring guide with limited noncommercial academic research permission: https://www.nelp.ca/s/I-PANAS-SF-ScoringGuide-abnr.pdf
- PhenX — PANAS-X protocol summarizing noncommercial permission and written permission for commercial use: https://www.phenxtoolkit.org/protocols/view/180501?origin=search
- CamCOPS — CAPE-42 documentation noting freeware/public-domain claim based on 2014 personal communication: https://camcops.readthedocs.io/en/latest/tasks/cape.html
- Original PNI 52-item validation article (APA copyright notice): https://doi.org/10.1037/a0016530
- PubMed — OCI-R original development/validation, 18 items and six subscales: https://pubmed.ncbi.nlm.nih.gov/12501574/
- Official PDQ-4 site — 99 True/False items and follow-up screen: https://www.pdq4.com/

## 3. Audit struktur sesi yang diminta

| Kunci aplikasi | Rencana instrumen | Jumlah |
|---|---|---:|
| sesi5 (rancangan pengguna Sesi 3) | PHQ-9 (9) + MDQ (15) + I-PANAS-SF (10) + PANAS (20) + DERS-18 (18) | 72 |
| sesi6 (rancangan pengguna Sesi 4) | BDI-II (21) + MDQ (15) + BRUMS (24) + DERS-18 (18) | 78 |
| sesi7 (rancangan pengguna Sesi 5) | BDI-II (21) + HCL-32 (32) + POMS-SF (30) + TEMPS-A Short (39) | 122 |
| sesi8 (rancangan pengguna Sesi 6) | PID-5-BF (25) **atau** PDQ-4 (99) | alternatif |
| sesi9 (rancangan pengguna Sesi 7) | MSI-BPD (10) | 10 |
| sesi10 (rancangan pengguna Sesi 8) | PAI (344) | 344 |
| sesi11 (rancangan pengguna Sesi 9) | enam kelompok alternatif, termasuk satu pasangan DSM-5 Level 1/SCL-90-R yang berulang | belum diputuskan |

Perhitungan Sesi 11: bila enam pasangan dipilih satu per kelompok dan pasangan terakhir yang berulang tetap dihitung, rentang matematisnya **119–321**, bukan 327. Bila pasangan berulang dihapus, rentangnya **96–231**. Duplikasi tidak boleh dihapus sepihak dari spesifikasi; perlu keputusan pemilik kebutuhan sebelum sesi dirancang final.

Instrumen yang berulang di antara sesi: MDQ dan DERS-18 pada sesi5/sesi6; BDI-II pada sesi6/sesi7. Simpan skor tiap pelaksanaan secara terpisah. Tentukan alasan retest, interval, kondisi perubahan, dan cara membandingkan sebelum ada pengukuran berulang; jangan gabungkan nilai lintas sesi.

## 4. Syarat teknis sebelum aktivasi

- Item bank harus berasal dari versi yang diizinkan dan disimpan dengan ID versi; jangan membuat parafrasa otomatis.
- Skoring harus deterministik di sisi server, diuji dengan contoh resmi/manual yang sah, termasuk data hilang, respons di luar rentang, subskala, dan interpretasi.
- Trigger kritis (khususnya PHQ-9 item 9 dan setiap item keselamatan dari instrumen lain) harus menghasilkan permintaan tindak lanjut langsung oleh pemeriksa dan tidak boleh ditangani sebagai diagnosis atau keputusan risiko oleh AI.
- Data persetujuan dan persetujuan pemrosesan AI harus terpisah dari persetujuan pengisian tes; item bank/hasil sensitif tidak boleh dikirim ke provider AI tanpa dasar pemrosesan yang sesuai.
- AI hanya boleh menyusun draf ringkasan setelah izin dan minimisasi data; skoring, flag keselamatan, dan validasi harus tetap deterministik. Pemeriksa manusia menyunting dan menyetujui hasil final.
- Uji end-to-end harus mencakup pembuatan tautan, token sekali pakai, klaim perangkat, persetujuan, satu pertanyaan per halaman, simpan/resume, submit lengkap, perhitungan server, daftar hasil pemeriksa, audit trail, dan penolakan versi yang tidak diizinkan.

## 5. Status saat ini — 11 Desember 2026

- **Kuesioner sesi utama:** hanya Sesi 4 yang saat ini diizinkan untuk penerbitan tautan baru. Sesi 4 adalah check-in eksploratif 25 butir buatan aplikasi, bukan instrumen tervalidasi, bukan alat diagnosis, dan tidak memiliki norma/cut-off psikometrik tervalidasi.
- **Sesi 1–3 dan Sesi 5–12 yang tercatat dalam katalog:** tetap nonaktif untuk klien. Sesi tambahan berisi metadata rencana, bukan formulir klien lengkap. Teks item, hak digital/terjemahan, versi Bahasa Indonesia, skoring, dan keselamatan harus diperiksa satu per satu sebelum ada sesi dibuka.
- **Jumlah sesi:** dokumen dan katalog yang diaudit belum membuktikan 13 sesi bernomor unik yang lengkap. Entri arsip/legacy tidak boleh dihitung sebagai sesi tambahan; jangan membuat Sesi 13 atau mengubah susunan tanpa spesifikasi yang jelas.
- **K1/K2:** aktif pada alur HIV/Psikososial HIV yang terpisah, sebagai instrumen internal orisinal dan deskriptif. K1 tetap membutuhkan konfirmasi cakupan petugas manusia/protokol follow-up dan tautan 24 jam; K2 memiliki tautan 7 hari. Keduanya bukan bagian dari 13 sesi menu Kuesioner.
- **Alur asesmen klinis dua sesi:** tetap dijeda; arsip hasil lama hanya dapat ditinjau oleh pemeriksa yang berwenang. Ini berbeda dari Sesi 4 dan K1/K2.
- **Verifikasi teknis:** CI dan deployment sebelumnya lulus smoke test domain/asset dan batas autentikasi API. Itu belum membuktikan pengisian klien end-to-end di produksi. Tes integrasi handler Worker dengan KV sintetis kini ditambahkan untuk menguji pembuatan/resolve tautan, validasi, penyimpanan, pembatasan pengiriman ulang, privasi respons klien, dan akses hasil pemeriksa.

## 6. Kebijakan penggunaan sementara

Kebijakan operasional sementara telah ditetapkan dalam [Kebijakan Sementara Penggunaan Instrumen](./INTERIM-INSTRUMENT-USE-POLICY.md). Tidak ada instrumen pihak ketiga tambahan yang dibuka hanya berdasarkan tersedianya PDF, klaim gratis/nonkomersial, atau adanya kode lama. Sesi 4 hanya merupakan check-in eksploratif buatan aplikasi dan tidak menggantikan instrumen klinis tervalidasi. K1/K2 beroperasi terpisah dengan pengamanan masing-masing.

## 7. Pembatasan alur yang belum siap

- Endpoint asesmen klinis dua sesi tetap ditahan; data historis tetap dapat ditinjau pemeriksa.
- Sesi 1–3 dan Sesi 5–12 pada katalog tetap nonaktif sampai izin, versi bahasa, validasi, skoring, perlindungan data, dan keselamatan lengkap.
- K1/K2 tidak dinonaktifkan oleh pembatasan katalog: keduanya menggunakan /api/hiv-psychosocial/* dan tetap terpisah. K1 hanya boleh diterbitkan ketika petugas terlatih dan prosedur tindak lanjut langsung tersedia; pengingat ini bukan pengganti tindak lanjut manusia.
- Jurnaling Klien, Rekam Klinis, dokumentasi klinis, arsip hasil, dan fitur lain yang tidak terkait tidak boleh diubah ketika memperbaiki alur kuesioner.
## 5. Status saat ini

- Sesi 5–12 tampil sebagai **katalog persiapan** pada UI aktif; tampilannya hanya menunjukkan rencana dan hambatan, bukan formulir klien.
- Semua sesi tambahan tetap nonaktif pada frontend dan belum masuk allowlist Worker.
- Tidak ada item bank, kunci skoring, norma, atau laporan otomatis baru yang diaktifkan.
- CI terbaru pada branch perbaikan lulus; deployment Worker untuk PR dilewati.
- Aktivasi memerlukan kelengkapan bukti hak/versi/populasi, implementasi dan pengujian server, serta review keselamatan. Tidak boleh mengubah status ke aktif hanya untuk menghilangkan label “Belum tersedia”.


## 6. Kebijakan penggunaan sementara (10 Desember 2026)

Kebijakan operasional sementara telah disetujui dan dicatat dalam [Kebijakan Sementara Penggunaan Instrumen](./INTERIM-INSTRUMENT-USE-POLICY.md). Hasilnya: belum ada kandidat tambahan yang memenuhi seluruh bukti untuk aktivasi. MSPSS dan bentuk CDC-Kaiser ACE berstatus bersyarat tetapi tetap nonaktif; C-SSRS dan WHODAS 2.0 tetap menunggu verifikasi/lisensi. Tidak ada instrumen tambahan yang diaktifkan pada pembaruan ini. Sesi 1–4 juga sedang dijeda untuk pengisian klien; status ini tidak mengaktifkan kembali sesi lama. Audit hak dan validasi tetap diperlukan sebelum pemulihan.


## 7. Penonaktifan alur intake tambahan

Audit terbaru menemukan bahwa alur asesmen klinis dua sesi dan HIV/psikososial K1/K2 masih dapat menerbitkan tautan walaupun penonaktifan legacy sudah diberlakukan. Kedua alur tersebut kini dinonaktifkan pada halaman klien, dashboard, Worker, dan cache PWA. Arsip hasil dan tinjauan pemeriksa tetap tersedia. Tidak ada data historis yang dihapus. Aktivasi ulang memerlukan persetujuan eksplisit dan kelengkapan seluruh bukti pada kebijakan sementara.
