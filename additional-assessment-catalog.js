/* Additional assessment catalog.
 * These are planning records only: no copyrighted/proprietary item text is stored here.
 * All new sessions remain non-launchable until local-language validation, licensing,
 * deterministic scoring, safety review, and server-side allowlisting are complete.
 */
(function (root) {
  "use strict";
  root.ADDITIONAL_SESSION_CATALOG = [
    {
      key: "sesi5", requestedSession: 3, label: "Sesi 5",
      title: "Afek, Depresi & Regulasi Emosi",
      subtitle: "PHQ-9, MDQ, I-PANAS-SF, PANAS & DERS-18 · 72 butir",
      totalItems: 72, totalItemsLabel: "72 butir",
      instruments: [
        { id: "PHQ-9", items: 9 }, { id: "MDQ", items: 15 },
        { id: "I-PANAS-SF", items: 10 }, { id: "PANAS", items: 20 },
        { id: "DERS-18", items: 18 }
      ],
      reviewFlags: [
        "PHQ-9 dinyatakan domain publik, tetapi versi dan format respons Indonesia harus ditetapkan. Studi UGM pada 1.310 respons mendapati struktur dua faktor lebih sesuai; respons kategori tertinggi pada item 5 dan 9 berfungsi kurang optimal. Jangan mengubah kategori atau cut-off tanpa validasi versi.",
        "PHQ-9 item 9 harus memicu klarifikasi keselamatan langsung oleh pemeriksa; jangan membuat klasifikasi risiko otomatis dari jawaban tunggal.",
        "MDQ terdiri dari 13 butir gejala dan dua tindak lanjut (ko-kemunculan dan gangguan fungsi); skrining positif mensyaratkan >=7 gejala, ko-kemunculan, dan gangguan fungsi sedang/berat. Jangan menjumlahkan 15 butir sebagai skor tunggal. Pemegang hak/publisher perlu mengonfirmasi izin integrasi digital.",
        "DERS-SF Indonesia diteliti pada 738 pelajar/mahasiswa nonklinis. Studi tersebut membandingkan versi 18, 17 (menghapus item 6), dan 15 butir (menghapus subskala awareness); model 17/15 butir lebih sesuai pada CFA. Jangan menganggap hasil tersebut memvalidasi bentuk 18 butir untuk populasi klinis atau mengganti versi tanpa persetujuan.",
        "I-PANAS-SF adalah 10 butir; panduan skoring yang ditemukan memberi izin hanya kepada peneliti akademik untuk riset akademik nonkomersial. Itu belum membuktikan izin untuk aplikasi klinis/digital atau pengisian pasien. Minta izin tertulis yang sesuai sebelum integrasi.",
        "PANAS penuh adalah 20 butir. Sumber izin yang ditemukan menyebut penggunaan nonkomersial dengan atribusi, namun juga mensyaratkan persetujuan penulis dan APA; ruang lingkup aplikasi klinis/digital belum terbukti. Jangan anggap bebas pakai hanya karena PDF tersedia.",
        "I-PANAS-SF dan PANAS mengukur afek dengan instrumen berbeda; jangan gabungkan skor atau normanya. Pastikan bentuk Bahasa Indonesia, instruksi periode, hak digital, dan algoritma skoring untuk versi yang tepat."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi6", requestedSession: 4, label: "Sesi 6",
      title: "Depresi, Bipolaritas, Mood & Regulasi Emosi",
      subtitle: "BDI-II, MDQ, BRUMS & DERS-18 · 78 butir",
      totalItems: 78, totalItemsLabel: "78 butir",
      instruments: [
        { id: "BDI-II", items: 21 }, { id: "MDQ", items: 15 },
        { id: "BRUMS", items: 24 }, { id: "DERS-18", items: 18 }
      ],
      reviewFlags: [
        "BDI-II memiliki administrasi on-screen/remote dan skoring digital melalui produk Pearson berlisensi (Qualification Level B); ini tidak memberikan hak untuk menyalin item ke aplikasi sendiri. Adaptasi/penerjemahan memerlukan izin Pearson sesuai Global Rights Licensing.",
        "MDQ terdiri dari 13 gejala plus ko-kemunculan dan gangguan fungsi; gunakan algoritma tiga komponen, bukan jumlah sederhana 15 item. Pastikan izin publisher untuk integrasi digital.",
        "DERS-18 mempunyai catatan bukti versi Indonesia yang berasal dari sampel pelajar/mahasiswa nonklinis; kecocokan struktur 18-butir dan penerapannya pada populasi klinis belum terkonfirmasi.",
        "MDQ dan DERS-18 juga muncul pada sesi lain; tetapkan alasan retest, interval, kondisi pembanding, dan interpretasi perubahan. Hak penggunaan BRUMS serta versi adaptasi Indonesianya juga belum diverifikasi."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi7", requestedSession: 5, label: "Sesi 7",
      title: "Bipolaritas, Mood & Temperamen",
      subtitle: "BDI-II, HCL-32, POMS-SF & TEMPS-A Singkat · 122 butir",
      totalItems: 122, totalItemsLabel: "122 butir",
      instruments: [
        { id: "BDI-II", items: 21 }, { id: "HCL-32", items: 32 },
        { id: "POMS-SF", items: 30 }, { id: "TEMPS-A Singkat", items: 39 }
      ],
      reviewFlags: [
        "BDI-II berulang dari Sesi 6; tetapkan alasan dan interval retest serta izin Pearson untuk penerjemahan/adaptasi dan administrasi digital.",
        "Salinan publik HCL-32 yang ditelusuri mencantumkan “Reproduced by AstraZeneca with permission”; itu bukan izin umum bagi aplikasi lain. Hak integrasi digital dan terjemahan Bahasa Indonesia tetap harus dibuktikan.",
        "BRUMS adalah 24 descriptor dengan enam subskala (masing-masing empat descriptor), respons lima tingkat dan instruksi waktu 'saat ini' pada bentuk standar. Karena diturunkan dari POMS, jangan menganggap halaman informasi BRUMS sebagai izin reproduksi item; hak digital dan adaptasi Indonesia belum terbukti.",
        "POMS-SF 30 butir yang diminta tampaknya merujuk bentuk ringkas lama Shacham (1983); sumber yang ditelusuri menyebut POMS berada di bawah hak publisher/pemilik POMS. Pearson POMS-2 short form yang sekarang dipasarkan berisi 35 item, usia 13+, dan administrasi digital melalui platform MHS berlisensi. Jangan mencampur item, norma, atau scoring 30-item dengan POMS-2 35-item.",
        "Konfirmasi tertulis penggunaan digital untuk versi 30 item dengan pemegang hak/publisher (MHS/EDITs/APA sesuai bentuk yang dipilih); lisensi platform Pearson/MHS bukan otomatis izin untuk meng-host item dalam aplikasi ini.",
        "TEMPS-A short 39 item dikembangkan dari 110 item dan memiliki bukti validasi bentuk Inggris pada sampel 510 peserta. Itu tidak otomatis memvalidasi terjemahan Indonesia; pada studi Jepang, bentuk 39 item memiliki poor model fit dan peneliti mengusulkan bentuk 18 item. Pastikan bahasa/edisi dan struktur lima subskala yang tepat.",
        "Hak reproduksi/digital dan izin terjemahan TEMPS-A short belum dibuktikan; validasi negara lain tidak memberi hak untuk menerjemahkan atau mengubah bentuk."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi8", requestedSession: 6, label: "Sesi 8",
      title: "Ciri Kepribadian",
      subtitle: "PID-5-BF (25) atau PDQ-4 (99) · pilih salah satu",
      totalItems: null, totalItemsLabel: "25 atau 99 butir — alternatif",
      alternatives: [
        { id: "PID-5-BF", items: 25 },
        { id: "PDQ-4", items: 99 }
      ],
      reviewFlags: [
        "PID-5-BF Adult berjumlah 25 butir; sumber NIH/FITBIR menyatakan reproduksi tanpa izin dibatasi untuk peneliti/klinisi pada pasien mereka, sedangkan penggunaan lain perlu izin.",
        "PDQ-4 berjumlah 99 butir dan merupakan alternatif berbeda; hak digital, adaptasi Indonesia, validitas, dan skoring versi tepat belum diverifikasi.",
        "PID-5-BF dan PDQ-4 tidak boleh digabung sebagai satu skor; pilih satu instrumen dan simpan identitas versinya."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi9", requestedSession: 7, label: "Sesi 9",
      title: "Skrining Gejala Borderline",
      subtitle: "MSI-BPD · 10 butir",
      totalItems: 10, totalItemsLabel: "10 butir",
      instruments: [{ id: "MSI-BPD", items: 10 }],
      reviewFlags: [
        "MSI-BPD adalah skrining dan perlu wawancara klinis; bukan diagnosis otomatis.",
        "FITBIR/NIH mendeskripsikan MSI-BPD sebagai 10 item ya/tidak dan mencatat struktur formulir tersebut tidak memiliki hak cipta; simpan atribusi/sumber versi dan periksa ketentuan penggunaan dari pemegang instrumen sebelum digitalisasi.",
        "MSI-BPD adalah alat skrining untuk menentukan kebutuhan evaluasi lebih lanjut, bukan diagnosis. Bukti cut-off dan kesesuaian untuk populasi sasaran aplikasi di Indonesia tetap perlu dikaji; satu studi populasi mahasiswa tidak otomatis mewakili populasi klinis."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi10", requestedSession: 8, label: "Sesi 10",
      title: "Dukungan Sosial, Stres & Adaptasi",
      subtitle: "MSPSS, MOS-SSS, SRRS, PSS-10, DUSOCS, WHODAS 2.0, WHOQOL-BREF, SASS, FAD, ECR, ACEs, HEADSSS & asesmen biopsikososial",
      totalItems: null, totalItemsLabel: "165 butir terhitung pada instrumen bernomor tetap; total akhir bergantung pilihan versi dan asesmen naratif",
      instruments: [
        { id: "MSPSS", items: 12 },
        { id: "MOS-SSS", items: 19 },
        { id: "SRRS / Holmes-Rahe", items: 43 },
        { id: "PSS-10", items: 10 },
        { id: "DUSOCS", items: 24 },
        { id: "WHODAS 2.0", items: null, alternatives: [12, 36] },
        { id: "WHOQOL-BREF", items: 26 },
        { id: "SASS", items: 21 },
        { id: "FAD", items: null, alternatives: [60, 12] },
        { id: "ECR-R / ECR-S", items: null, alternatives: [36, 12] },
        { id: "ACEs", items: 10 },
        { id: "HEADSSS Assessment", items: null, population: "Remaja dan dewasa muda" },
        { id: "Biopsychosocial Assessment Form / Culturagram", items: null, type: "Wawancara/pemetaan naratif" }
      ],
      reviewFlags: [
        "Katalog ini belum mengaktifkan kuesioner atau menyimpan teks butir. Verifikasi pemegang hak, versi resmi, izin reproduksi digital, adaptasi Bahasa Indonesia, atribusi, dan algoritma skoring setiap instrumen secara terpisah.",
        "WHODAS 2.0: WHO menyebut akses gratis/publik, tetapi penggunaan pada sistem rekam elektronik atau sistem pengumpulan data elektronik tetap harus mengikuti proses lisensi WHO yang berlaku; jangan menyamakan penggunaan klinisi pada pasien sendiri dengan integrasi aplikasi. Terjemahan/adaptasi tidak boleh mengubah isi tanpa otorisasi.",
        "WHOQOL-BREF: hak cipta WHO dipegang WHO atas nama WHOQOL field centres. Dapatkan izin tertulis untuk reproduksi, penerjemahan, dan integrasi digital; gunakan syntax/scoring resmi dan versi bahasa yang diotorisasi.",
        "WHODAS 2.0, WHOQOL-BREF, PSS-10, MSPSS, MOS-SSS, DUSOCS, SRRS, SASS, FAD, ECR-R/ECR-S dan ACEs bukan satu skala gabungan. Jangan menjumlahkan skor lintas instrumen atau mengarang norma/cut-off.",
        "FAD 60 butir dan General Functioning 12 butir adalah bentuk berbeda; ECR-R 36 butir dan ECR-S 12 butir juga bukan versi yang dapat dipertukarkan tanpa verifikasi. Tetapkan versi, bahasa, periode rujukan, skoring, dan norma secara eksplisit.",
        "SRRS/Holmes-Rahe menghasilkan indeks peristiwa/perubahan hidup, bukan diagnosis atau prediksi pasti penyakit; pertimbangkan konteks budaya dan relevansi bobot peristiwa di Indonesia.",
        "HEADSSS adalah kerangka wawancara psikososial untuk remaja/dewasa muda, bukan kuesioner psikometrik tunggal. Terapkan persetujuan/assent sesuai usia, privasi, batas kerahasiaan, perlindungan anak, dan jalur eskalasi safeguarding.",
        "Biopsychosocial Assessment Form dan Culturagram adalah kerangka pengumpulan informasi/pemetaan, bukan skor psikometrik baku. Batasi data sensitif, dokumentasikan sumber informasi, dan hindari inferensi budaya yang stereotip.",
        "ACEs muncul juga di Sesi 2 dan Sesi 12; MSPSS dan ECR muncul lagi di Sesi 11. Tetapkan tujuan, alasan pengulangan, interval, serta penanganan data longitudinal agar hasil tidak dihitung ganda."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi11", requestedSession: 9, label: "Sesi 11",
      title: "Sikap Sosial, Relasi Interpersonal & Perilaku",
      subtitle: "IAT, SDO, RWA, MRS, ASI, Bogardus, IRI, PTM, BPAQ, UCLA Loneliness, MSPSS, ECR-R, RSES, GEQ & FIRO-B",
      totalItems: null, totalItemsLabel: "Belum ditetapkan — beberapa instrumen memiliki format/versi berbeda atau tidak menggunakan jumlah butir tetap",
      instruments: [
        { id: "Implicit Association Test (IAT)", items: null, type: "Tugas berbasis waktu respons" },
        { id: "Social Dominance Orientation Scale (SDO)", items: null },
        { id: "Right-Wing Authoritarianism Scale (RWA)", items: null },
        { id: "Modern Racism Scale (MRS)", items: null },
        { id: "Ambivalent Sexism Inventory (ASI)", items: null },
        { id: "Bogardus Social Distance Scale", items: null, type: "Skala jarak sosial; format bergantung versi" },
        { id: "Interpersonal Reactivity Index (IRI)", items: null },
        { id: "Prosocial Tendencies Measure (PTM)", items: null },
        { id: "Buss-Perry Aggression Questionnaire (BPAQ)", items: null },
        { id: "UCLA Loneliness Scale", items: null, alternatives: ["20-item", "short forms"] },
        { id: "MSPSS", items: 12 },
        { id: "ECR-R", items: 36 },
        { id: "Rosenberg Self-Esteem Scale (RSES)", items: null },
        { id: "Group Environment Questionnaire (GEQ)", items: null },
        { id: "Fundamental Interpersonal Relations Orientation-Behavior (FIRO-B)", items: null }
      ],
      reviewFlags: [
        "Instrumen sikap sosial, ideologi, prasangka, dan jarak sosial bersifat sensitif. Gunakan hanya untuk tujuan yang sah, relevan, proporsional, dan dijelaskan kepada responden; jangan gunakan skor untuk memberi label identitas, menentukan kelayakan layanan, atau membuat keputusan otomatis yang merugikan.",
        "IAT merupakan tugas eksperimental berbasis waktu respons, bukan alat diagnosis atau bukti tunggal tentang keyakinan/perilaku individu. Interpretasi individual memiliki keterbatasan reliabilitas dan validitas; jangan mengubahnya menjadi skor klinis.",
        "SDO, RWA, MRS, ASI, Bogardus, IRI, PTM, BPAQ, UCLA Loneliness, MSPSS, ECR-R, RSES, GEQ, dan FIRO-B memiliki versi, panjang, lisensi, norma, dan/atau syarat administrasi yang berbeda. Konfirmasi sumber primer dan hak penggunaan untuk tiap versi sebelum digitalisasi.",
        "FIRO-B merupakan instrumen komersial/proprietary; jangan menyalin butir, skoring, atau profil hasil tanpa lisensi yang secara eksplisit mencakup penggunaan aplikasi.",
        "MSPSS dan ECR-R juga muncul di Sesi 10; hindari pengisian ulang tanpa tujuan klinis/penelitian yang jelas dan dokumentasikan alasan retest.",
        "Jangan menyamakan konstruk sikap sosial dengan diagnosis gangguan mental. Hasil bersifat kontekstual dan memerlukan penilaian profesional; jangan membuat cut-off atau norma lokal tanpa bukti validasi."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi12", requestedSession: 10, label: "Sesi 12",
      title: "Keluarga, Keselamatan & Fungsi Sosial",
      subtitle: "Eco-Map, Genogram, Culturagram, FAD, FACES IV, PSI, ACEs, C-SSRS, AUDIT, DAST, CTS2, PIE, SFQ, CAN, Katz ADL & Lawton IADL",
      totalItems: null, totalItemsLabel: "Belum ditetapkan — kombinasi instrumen terstruktur dan pemetaan/wawancara",
      instruments: [
        { id: "Eco-Map", items: null, type: "Pemetaan ekologi" },
        { id: "Genogram", items: null, type: "Pemetaan keluarga" },
        { id: "Culturally Adapted Culturagram", items: null, type: "Pemetaan budaya" },
        { id: "FAD (McMaster Model)", items: null, alternatives: [60, 12] },
        { id: "FACES IV", items: null },
        { id: "Parenting Stress Index (PSI)", items: null },
        { id: "ACEs Questionnaire", items: 10 },
        { id: "Columbia-Suicide Severity Rating Scale (C-SSRS)", items: null, type: "Wawancara/versi bergantung protokol" },
        { id: "AUDIT", items: 10 },
        { id: "DAST", items: null, alternatives: ["DAST-10", "DAST-20"] },
        { id: "CTS2", items: 78 },
        { id: "Person-In-Environment (PIE) System", items: null, type: "Sistem asesmen/klasifikasi" },
        { id: "Social Functioning Questionnaire (SFQ)", items: 8 },
        { id: "Camberwell Assessment of Need (CAN)", items: null },
        { id: "Katz Index of Independence in ADL", items: 6 },
        { id: "Lawton IADL Scale", items: 8 }
      ],
      reviewFlags: [
        "C-SSRS menyangkut keselamatan bunuh diri. Jangan membuat alur self-service tanpa protokol klinis, petugas terlatih, penilaian langsung, eskalasi segera, dokumentasi, dan jalur layanan darurat yang sesuai lokasi. Skor tidak boleh menjadi satu-satunya penentu risiko atau disposisi.",
        "AUDIT dan DAST adalah alat skrining penggunaan alkohol/zat, bukan diagnosis. Tetapkan versi yang tepat, izin penggunaan, bahasa tervalidasi, prosedur tindak lanjut, dan rujukan.",
        "CTS2 menyentuh kekerasan/konflik pasangan. Perhatikan keselamatan responden, privasi perangkat, risiko pasangan mengakses jawaban, persetujuan, safeguarding, dan prosedur respons pengungkapan kekerasan.",
        "FAD 60 butir dan General Functioning 12 butir adalah bentuk berbeda; jangan menggabungkan skoringnya. FAD juga muncul di Sesi 10; ACEs muncul di Sesi 2 dan Sesi 10. Rencanakan alasan pengulangan dan pengelolaan longitudinal.",
        "Eco-Map, Genogram, Culturagram, dan PIE merupakan kerangka pemetaan/asesmen yang membutuhkan pelatihan dan konteks; bukan kuesioner dengan skor total universal. Batasi identitas pihak ketiga dan data keluarga yang tidak diperlukan.",
        "FACES IV, PSI, CAN, SFQ, Katz ADL, dan Lawton IADL memiliki versi, lisensi, dan aturan skoring yang harus diperiksa pada sumber resmi. Jangan membuat item, norma, atau cut-off pengganti.",
        "Seluruh instrumen tetap nonaktif sampai hak penggunaan digital/terjemahan, validitas Bahasa Indonesia, skoring deterministik, perlindungan data, serta protokol keselamatan ditinjau dan disetujui."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi11_legacy", requestedSession: 9, label: "Sesi 11 (Rencana sebelumnya)",
      title: "Asesmen Lanjutan Gejala & Pola Kepribadian",
      subtitle: "Pilihan instrumen alternatif · jumlah butir perlu ditetapkan",
      totalItems: null, totalItemsLabel: "Belum ditetapkan — kombinasi 119–321 butir jika pasangan duplikat dihitung dua kali",
      alternatives: [
        [{ id: "OCI-R", items: 18 }, { id: "Y-BOCS SR", items: 10 }],
        [{ id: "PQ-B", items: 21 }, { id: "CAPE", items: 42 }],
        [{ id: "PNI", items: 52 }, { id: "NPI-16", items: 16 }],
        [{ id: "LSRP", items: 26 }, { id: "SRP-SF", items: 29 }],
        [{ id: "DSM-5 Level 1", items: 23 }, { id: "SCL-90-R", items: 90 }],
        [{ id: "DSM-5 Level 1", items: 23 }, { id: "SCL-90-R", items: 90 }]
      ],
      reviewFlags: [
        "Y-BOCS suite termasuk versi self-report dan turunannya dimiliki OCD Scales, Inc. Penggunaan digital, integrasi aplikasi/EHR, dan digitalisasi membutuhkan perjanjian lisensi; adaptasi/terjemahan perlu otorisasi. Pastikan apakah spesifikasi yang dimaksud Y-BOCS-SR atau Y-BOCS-II-SR dan cocokkan versi serta jumlah 10 butir.",
        "OCI-R berjumlah 18 butir. Sumber yang ditelusuri saling bertentangan tentang lisensinya; satu sumber sekunder memperingatkan perlu izin/penerbitan, sumber lain mengklasifikasikan open. Terapkan pembacaan ketat: jangan digitalisasi sebelum pemegang hak/penerbit mengonfirmasi tertulis.",
        "PQ-B berjumlah 21 item ya/tidak; item yang dijawab 'ya' mendapat penilaian distress lanjutan. Lab pengembang menyatakan PQ versi mereka dapat digunakan untuk riset/klinis/EHR tanpa biaya per pengisian, tetapi izin terjemahan dan back-translation harus diminta kepada Dr. Rachel Loewy. Pastikan versi PQ-B yang tepat, terjemahan Indonesia yang disetujui, dan tidak ada biaya per use.",
        "CAPE-42 berjumlah 42 item dengan respons frekuensi dan distress (dua penilaian per prompt). Dokumentasi CamCOPS menyebut freeware/public domain berdasarkan komunikasi pribadi tahun 2014, tetapi itu bukan lisensi primer terkini. Pastikan versi, hak digital, bahasa Indonesia, dan struktur respons ganda sebelum pemakaian.",
        "PNI 52 item: sumber sekunder mengklasifikasikan copyright/author permission. Artikel validasi awal PNI diterbitkan di jurnal APA; minta kepastian hak dari pemegang hak/penulis sebelum reproduksi digital.",
        "NPI-16 adalah alternatif terpisah (16 forced-choice pairs). Sumber yang ditemukan berbeda pendapat: sebuah disertasi menyebut instrumen dilindungi hak cipta dan meminta pengguna menghubungi Daniel Ames, sedangkan PsyToolkit mengizinkan penggunaan skala terbitan dengan atribusi. Terapkan pembacaan ketat dan dapatkan konfirmasi tertulis; jangan meminjam izin PNI untuk NPI-16.",
        "LSRP 26 butir: sumber sekunder memberi indikasi penggunaan riset akademik nonkomersial dengan atribusi, tetapi belum membuktikan hak untuk aplikasi klinis/digital.",
        "SRP-SF 29 butir yang dirujuk Paulhus et al. (2016) terdiri dari empat facet (interpersonal 7, affective 7, lifestyle 7, antisocial 8). Pastikan edisi yang dimaksud karena SRP/SRP-II/SRP-III/SRP-IV memiliki panjang berbeda; hak digital dan versi Indonesia tetap belum diverifikasi.",
        "DSM-5-TR Level 1 Adult berisi 23 butir. APA membatasi modifikasi dan penerjemahan tanpa izin tertulis; penggunaan elektronik oleh klinisi/peneliti untuk pasiennya sendiri memiliki ruang lingkup tertentu. Integrasi aplikasi atau distribusi lebih luas harus mendapat persetujuan sesuai ketentuan APA.",
        "SCL-90-R berisi 90 butir, usia 13+, Qualification Level B, dan Pearson menyediakan administrasi pada platformnya. Ini bukan izin menyalin item ke aplikasi sendiri; diperlukan lisensi Pearson yang secara eksplisit mencakup platform, terjemahan, dan norma.",
        "Pasangan DSM-5 Level 1/SCL-90-R tercantum dua kali; pemilik kebutuhan perlu memutuskan apakah duplikasi disengaja.",
        "Dengan enam pasangan termasuk duplikasi, rentang jumlah butir adalah 119–321, bukan 327. Jika pasangan duplikat dihapus, rentangnya 96–231."
      ],
      enabled: false, status: "blocked_pending_design_review"
    }


  ];
})(window);
