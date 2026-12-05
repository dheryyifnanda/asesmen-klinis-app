// instruments.js - Bank Soal & Norma Psikometri Klinis Lengkap (3 Sesi)
const INSTRUMENTS = {
  "DERS-16": {
    id: "DERS-16",
    shortName: "DERS-16",
    title: "Kesulitan Regulasi Emosi (DERS-16)",
    clientInstruction: "Seberapa sering pernyataan-pernyataan berikut berlaku bagi Anda saat Anda merasa kesal, sedih, atau tertekan?",
    scale: [
      { value: 1, label: "Hampir tidak pernah (0-10%)" },
      { value: 2, label: "Kadang-kadang (11-35%)" },
      { value: 3, label: "Sekitar separuh waktu (36-65%)" },
      { value: 4, label: "Sebagian besar waktu (66-90%)" },
      { value: 5, label: "Hampir selalu (91-100%)" }
    ],
    items: [
      "Saya kesulitan memahami perasaan saya sendiri.",
      "Saya merasa bingung tentang apa yang sebenarnya saya rasakan.",
      "Ketika saya merasa kesal, saya kesulitan menyelesaikan pekerjaan.",
      "Ketika saya merasa kesal, saya menjadi tidak terkendali.",
      "Ketika saya merasa kesal, saya yakin akan tetap merasa seperti itu untuk waktu yang lama.",
      "Ketika saya merasa kesal, saya yakin pada akhirnya akan merasa sangat tertekan.",
      "Ketika saya merasa kesal, saya kesulitan berfokus pada hal lain.",
      "Ketika saya merasa kesal, saya merasa kehilangan kendali.",
      "Ketika saya merasa kesal, saya merasa malu pada diri sendiri karena merasakan hal tersebut.",
      "Ketika saya merasa kesal, saya merasa diri saya lemah.",
      "Ketika saya merasa kesal, saya kesulitan mengendalikan perilaku saya.",
      "Ketika saya merasa kesal, saya yakin tidak ada yang dapat saya lakukan untuk membuat diri merasa lebih baik.",
      "Ketika saya merasa kesal, saya menjadi kesal pada diri sendiri karena merasa seperti itu.",
      "Ketika saya merasa kesal, saya mulai merasa sangat buruk tentang diri sendiri.",
      "Ketika saya merasa kesal, saya kesulitan memikirkan hal lain.",
      "Ketika saya merasa kesal, emosi saya terasa sangat meluap dan menguasai diri saya."
    ],
    score: function (answers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var level = "Regulasi Emosi Cukup Adaptif";
      var severity = "normal";
      if (total >= 56) {
        level = "Disregulasi Emosi Tinggi (Prioritas Stabilisasi)";
        severity = "severe";
      } else if (total >= 40) {
        level = "Kesulitan Regulasi Emosi Sedang";
        severity = "moderate";
      } else if (total >= 28) {
        level = "Kesulitan Regulasi Ringan";
        severity = "mild";
      }
      return { total: total, display: total + " / 80", level: level, severity: severity };
    }
  },

  "LEC-5": {
    id: "LEC-5",
    shortName: "LEC-5",
    title: "Daftar Peristiwa Hidup Menekan (LEC-5)",
    clientInstruction: "Berikut adalah daftar peristiwa berat atau traumatis yang terkadang dialami orang. Pilih tingkat paparan yang paling sesuai dengan pengalaman hidup Anda.",
    scale: [
      { value: 0, label: "Tidak berlaku bagi saya" },
      { value: 1, label: "Tidak yakin" },
      { value: 2, label: "Tahu dari cerita orang lain" },
      { value: 3, label: "Bagian dari pekerjaan saya" },
      { value: 4, label: "Menyaksikannya langsung" },
      { value: 5, label: "Mengalaminya sendiri secara langsung" }
    ],
    items: [
      "Bencana alam (misalnya banjir, gempa bumi, badai)",
      "Kebakaran atau ledakan",
      "Kecelakaan transportasi serius (mobil, motor, kapal, pesawat)",
      "Kecelakaan serius di tempat kerja, rumah, atau saat aktivitas rekreasi",
      "Paparan zat beracun (bahan kimia berbahaya, radiasi)",
      "Serangan fisik (diserang, dipukul, ditampar, dihajar)",
      "Serangan dengan senjata (ditembak, ditusuk, diancam pisau/senjata)",
      "Kekerasan seksual (pemerkosaan, percobaan pemerkosaan, dipaksa melakukan tindakan seksual)",
      "Pengalaman seksual lain yang tidak diinginkan atau tidak nyaman",
      "Pertempuran atau berada di zona perang/konflik bersenjata",
      "Penawanan (diculik, disandera, ditahan secara paksa)",
      "Penyakit atau cedera yang mengancam nyawa",
      "Penderitaan manusia yang berat",
      "Kematian mendadak akibat kekerasan (pembunuhan, bunuh diri orang dekat)",
      "Kematian mendadak akibat kecelakaan pada orang terdekat",
      "Cedera serius, bahaya, atau kematian yang Anda sebabkan pada orang lain",
      "Peristiwa atau pengalaman lain yang sangat menekan/traumatis"
    ],
    score: function (answers) {
      var directCount = answers.filter(function (v) { return v === 5; }).length;
      var witnessCount = answers.filter(function (v) { return v === 4; }).length;
      var level = "Tidak Ada Paparan Langsung";
      var severity = "normal";
      if (directCount >= 2 || (directCount >= 1 && witnessCount >= 1)) {
        level = "Paparan Trauma Multipel (" + directCount + " dialami, " + witnessCount + " disaksikan)";
        severity = "severe";
      } else if (directCount === 1 || witnessCount >= 1) {
        level = "Teridentifikasi Paparan Peristiwa Traumatis";
        severity = "moderate";
      }
      return {
        directCount: directCount,
        witnessCount: witnessCount,
        display: "Dialami langsung: " + directCount + " | Disaksikan: " + witnessCount,
        level: level,
        severity: severity
      };
    }
  },

  "PCL-5": {
    id: "PCL-5",
    shortName: "PCL-5",
    title: "Respons terhadap Pengalaman Menekan / Traumatis (PCL-5)",
    clientInstruction: "Mengingat peristiwa paling menekan atau traumatis yang pernah Anda alami, seberapa terganggu Anda oleh masalah-masalah berikut selama satu bulan terakhir?",
    scale: [
      { value: 0, label: "Tidak sama sekali" },
      { value: 1, label: "Sedikit" },
      { value: 2, label: "Cukup / Sedang" },
      { value: 3, label: "Cukup berat / Sering" },
      { value: 4, label: "Sangat berat / Ekstrem" }
    ],
    items: [
      "Ingatan yang berulang, mengganggu, dan tidak diinginkan tentang pengalaman menekan tersebut?",
      "Mimpi yang berulang dan mengganggu tentang pengalaman menekan tersebut?",
      "Tiba-tiba merasa atau bertindak seolah-olah pengalaman menekan tersebut benar-benar terjadi kembali (seolah-olah Anda mengalaminya lagi di saat ini)?",
      "Merasa sangat sedih atau tertekan ketika sesuatu mengingatkan Anda pada pengalaman menekan tersebut?",
      "Mengalami reaksi fisik yang kuat ketika sesuatu mengingatkan Anda pada pengalaman menekan tersebut (misalnya jantung berdebar kencang, sulit bernapas, atau berkeringat)?",
      "Menghindari ingatan, pikiran, atau perasaan yang berkaitan dengan pengalaman menekan tersebut?",
      "Menghindari pengingat eksternal dari pengalaman menekan tersebut (misalnya orang, tempat, percakapan, aktivitas, benda, atau situasi tertentu)?",
      "Kesulitan mengingat bagian-bagian penting dari pengalaman menekan tersebut?",
      "Memiliki keyakinan negatif yang kuat tentang diri sendiri, orang lain, atau dunia (misalnya berpikir: \"Saya buruk\", \"Ada yang salah dengan diri saya\", \"Tidak ada yang bisa dipercaya\", atau \"Dunia ini sepenuhnya berbahaya\")?",
      "Menyalahkan diri sendiri atau orang lain atas terjadinya pengalaman menekan tersebut atau apa yang terjadi setelahnya?",
      "Memiliki perasaan negatif yang kuat seperti ketakutan, kengerian, kemarahan, rasa bersalah, atau rasa malu?",
      "Kehilangan minat pada aktivitas yang dulunya Anda nikmati?",
      "Merasa jauh atau terputus (terasing) dari orang lain?",
      "Kesulitan merasakan perasaan positif (misalnya tidak mampu merasakan kebahagiaan atau kasih sayang kepada orang-orang terdekat Anda)?",
      "Perilaku mudah marah, ledakan amarah, atau bertindak agresif?",
      "Mengambil terlalu banyak risiko atau melakukan hal-hal yang dapat membahayakan diri sendiri?",
      "Menjadi \"sangat waspada\", berjaga-jaga, atau terus-menerus awas terhadap bahaya?",
      "Merasa gelisah atau sangat mudah terkejut/kaget?",
      "Mengalami kesulitan berkonsentrasi?",
      "Mengalami kesulitan untuk mulai tidur atau tetap tertidur?"
    ],
    score: function (answers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var bSlice = answers.slice(0, 5);
      var cSlice = answers.slice(5, 7);
      var dSlice = answers.slice(7, 14);
      var eSlice = answers.slice(14, 20);

      var clusterB = bSlice.reduce(function (a, b) { return a + b; }, 0);
      var clusterC = cSlice.reduce(function (a, b) { return a + b; }, 0);
      var clusterD = dSlice.reduce(function (a, b) { return a + b; }, 0);
      var clusterE = eSlice.reduce(function (a, b) { return a + b; }, 0);

      var bMetCount = bSlice.filter(function (v) { return v >= 2; }).length;
      var cMetCount = cSlice.filter(function (v) { return v >= 2; }).length;
      var dMetCount = dSlice.filter(function (v) { return v >= 2; }).length;
      var eMetCount = eSlice.filter(function (v) { return v >= 2; }).length;

      var level = "Di Bawah Cut-off Klinis";
      var severity = "normal";
      if (total >= 31) {
        level = "Indikasi Klinis PTSD (Cut-off 31-33)";
        severity = "severe";
      } else if (total >= 20) {
        level = "Gejala Sub-klinis Stres Pasca-Trauma";
        severity = "moderate";
      }

      return {
        total: total,
        clusterB: clusterB,
        clusterC: clusterC,
        clusterD: clusterD,
        clusterE: clusterE,
        bMet: bMetCount >= 1,
        cMet: cMetCount >= 1,
        dMet: dMetCount >= 2,
        eMet: eMetCount >= 2,
        display: total + " / 80 (B:" + clusterB + " | C:" + clusterC + " | D:" + clusterD + " | E:" + clusterE + ")",
        level: level,
        severity: severity
      };
    }
  },

  "ACES": {
    id: "ACES",
    shortName: "ACEs",
    title: "Pengalaman Masa Kecil & Lingkungan Keluarga (ACES)",
    clientInstruction: "Pertanyaan berikut berkaitan dengan pengalaman Anda sebelum berusia 18 tahun. Pilih Ya (1) atau Tidak (0) sesuai pengalaman yang benar-benar terjadi.",
    scale: [
      { value: 0, label: "Tidak" },
      { value: 1, label: "Ya" }
    ],
    items: [
      "Apakah orang tua atau orang dewasa lain di rumah Anda sering atau sangat sering memaki, menghina, merendahkan, mempermalukan Anda, atau bersikap sedemikian rupa sehingga Anda takut akan disakiti secara fisik?",
      "Apakah orang tua atau orang dewasa lain di rumah Anda sering atau sangat sering mendorong, mencengkeram, menampar, melempari Anda sesuatu, atau memukul Anda begitu keras hingga meninggalkan bekas luka atau cedera?",
      "Apakah orang dewasa atau seseorang yang berusia minimal 5 tahun lebih tua dari Anda pernah menyentuh, meraba-raba Anda, menyuruh Anda menyentuh tubuhnya secara seksual, atau mencoba/melakukan hubungan seksual dalam bentuk apa pun dengan Anda?",
      "Apakah Anda sering atau sangat sering merasa bahwa tidak ada seorang pun di keluarga Anda yang mencintai Anda, menganggap Anda penting/istimewa, atau anggota keluarga Anda tidak saling peduli, tidak dekat satu sama lain, dan tidak saling mendukung?",
      "Apakah Anda sering atau sangat sering merasa bahwa Anda tidak memiliki cukup makanan, harus memakai pakaian kotor, tidak ada yang melindungi Anda, atau orang tua Anda terlalu mabuk/terpengaruh zat sehingga tidak mampu merawat atau membawa Anda ke dokter saat membutuhkannya?",
      "Apakah orang tua kandung Anda pernah berpisah atau bercerai?",
      "Apakah ibu atau ibu tiri Anda sering atau sangat sering didorong, dicengkeram, ditampar, dilempari benda, ditendang, digigit, dipukul dengan kepalan tangan/benda keras, dipukul berulang kali selama beberapa menit, atau diancam dengan senjata tajam/senjata api?",
      "Apakah Anda pernah tinggal serumah dengan seseorang yang merupakan peminum alkohol berat atau pengguna narkoba/zat terlarang?",
      "Apakah ada anggota rumah tangga Anda yang mengalami depresi, gangguan jiwa, atau pernah mencoba bunuh diri?",
      "Apakah ada anggota rumah tangga Anda yang pernah masuk penjara?"
    ],
    score: function (answers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var level = "Tidak Terpapar (0)";
      var severity = "normal";
      if (total >= 4) { level = "Paparan Kumulatif Tinggi (>=4)"; severity = "severe"; }
      else if (total >= 1) { level = "Risiko Sedang (1-3)"; severity = "moderate"; }
      return { total: total, display: total + " / 10", level: level, severity: severity };
    }
  },

  "POLA-ASUH": {
    id: "POLA-ASUH",
    shortName: "Pola Asuh (Ibu & Ayah)",
    type: "dual-parent",
    title: "Persepsi Pola Asuh Orang Tua (Ibu & Ayah)",
    clientInstruction: "Isilah pernyataan berikut berdasarkan ingatan Anda mengenai sikap pengasuhan Ibu dan Ayah (atau figur pengganti) selama Anda tumbuh dewasa.",
    scale: [
      { value: 0, label: "Tidak Pernah" },
      { value: 1, label: "Jarang" },
      { value: 2, label: "Sering" },
      { value: 3, label: "Selalu" }
    ],
    items: [
      "Menunjukkan kasih sayang, kehangatan, dan perhatian secara terbuka kepada saya.",
      "Mau mendengarkan perasaan dan pendapat saya tanpa langsung menghakimi.",
      "Memberikan pujian atau penghargaan ketika saya berusaha melakukan sesuatu dengan baik.",
      "Membuat saya merasa aman dan diterima apa adanya saat saya membuat kesalahan.",
      "Sering mengkritik, membanding-bandingkan saya dengan orang lain, atau membuat saya merasa tidak pernah cukup baik.",
      "Bersikap dingin, cuek, atau menarik kasih sayang ketika saya tidak menuruti keinginannya.",
      "Sering memarahi, mempermalukan, atau melontarkan kata-kata menyakitkan di depan orang lain maupun di rumah.",
      "Mengatur hampir setiap keputusan kecil dalam hidup saya bahkan ketika usia saya sudah cukup mandiri.",
      "Menuntut kepatuhan mutlak dan tidak memberi ruang bagi saya untuk berbeda pendapat.",
      "Bersikap sangat cemas atau melarang saya mencoba hal-hal baru karena takut terjadi sesuatu yang buruk."
    ],
    score: function (answers) {
      var sumIbu = function (idxs) { return idxs.reduce(function (s, i) { return s + ((answers[i] && answers[i].ibu) || 0); }, 0); };
      var sumAyah = function (idxs) { return idxs.reduce(function (s, i) { return s + ((answers[i] && answers[i].ayah) || 0); }, 0); };

      var warmthIbu = sumIbu([0, 1, 2, 3]);
      var warmthAyah = sumAyah([0, 1, 2, 3]);
      var rejectIbu = sumIbu([4, 5, 6]);
      var rejectAyah = sumAyah([4, 5, 6]);
      var controlIbu = sumIbu([7, 8, 9]);
      var controlAyah = sumAyah([7, 8, 9]);

      var highNegative = rejectIbu >= 6 || rejectAyah >= 6 || controlIbu >= 6 || controlAyah >= 6 || warmthIbu <= 4 || warmthAyah <= 4;
      var modNegative = rejectIbu >= 4 || rejectAyah >= 4 || controlIbu >= 4 || controlAyah >= 4;

      var level = "Pola Asuh Cukup Suportif";
      var severity = "normal";
      if (highNegative) { level = "Indikasi Penolakan / Kontrol Tinggi"; severity = "severe"; }
      else if (modNegative) { level = "Dinamika Pengasuhan Perlu Eksplorasi"; severity = "moderate"; }

      return {
        warmthIbu: warmthIbu,
        warmthAyah: warmthAyah,
        rejectIbu: rejectIbu,
        rejectAyah: rejectAyah,
        controlIbu: controlIbu,
        controlAyah: controlAyah,
        display: "Hangat (I:" + warmthIbu + "/12, A:" + warmthAyah + "/12) | Tolak (I:" + rejectIbu + "/9, A:" + rejectAyah + "/9) | Kontrol (I:" + controlIbu + "/9, A:" + controlAyah + "/9)",
        level: level,
        severity: severity
      };
    }
  },

  "BULLYING": {
    id: "BULLYING",
    shortName: "Skrining Bullying",
    type: "bullying",
    title: "Skrining Riwayat Pengalaman Perundungan (Bullying)",
    clientInstruction: "Jawablah berdasarkan pengalaman Anda selama masa sekolah (SD, SMP, SMA), kuliah, maupun lingkungan kerja/sosial.",
    scale: [
      { value: 0, label: "Tidak Pernah" },
      { value: 1, label: "Sekali atau dua kali" },
      { value: 2, label: "Beberapa kali dalam sebulan" },
      { value: 3, label: "Hampir setiap minggu atau lebih" }
    ],
    items: [
      "Verbal: Saya diejek, dihina, diberi julukan buruk, atau ditertawakan dengan cara yang menyakitkan.",
      "Sosial/Relasional: Saya sengaja dikucilkan, diabaikan dari kelompok pertemanan, atau dijadikan bahan gosip/fitnah agar dijauhi orang lain.",
      "Fisik: Saya dipukul, didorong, ditendang, diludahi, atau dikunci di suatu ruangan dengan sengaja.",
      "Properti: Barang-barang pribadi atau uang saya sengaja diambil, disembunyikan, atau dirusak oleh orang lain.",
      "Siber (Cyberbullying): Saya menerima pesan ancaman, hinaan, penyebaran foto/aib, atau perundungan melalui media sosial dan grup pesan."
    ],
    contextualQuestions: [
      "1. Kapan dan di jenjang apa peristiwa tersebut paling intens terjadi? (SD / SMP / SMA / Kuliah / Tempat Kerja)",
      "2. Siapa pelaku utamanya? (Teman sebaya / Kakak kelas / Kelompok tertentu / Guru atau atasan)",
      "3. Apakah ada figur dewasa atau teman yang membela/membantu Anda saat itu? (Ya / Tidak, jelaskan singkat)",
      "4. Dampak apa yang masih terasa hingga sekarang akibat kejadian tersebut?"
    ],
    score: function (answers, contextAnswers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var level = "Tidak Ada / Minimal";
      var severity = "normal";
      if (total >= 8) { level = "Viktimisasi Perundungan Berat"; severity = "severe"; }
      else if (total >= 3) { level = "Riwayat Perundungan Signifikan"; severity = "moderate"; }
      else if (total >= 1) { level = "Paparan Perundungan Ringan"; severity = "mild"; }

      return { total: total, contextAnswers: contextAnswers || [], display: total + " / 15", level: level, severity: severity };
    }
  },

  "ECR-12": {
    id: "ECR-12",
    shortName: "ECR-12 (Kelekatan)",
    title: "Pola Kelekatan dalam Relasi Dekat (ECR-12)",
    clientInstruction: "Pernyataan berikut berkaitan dengan cara Anda merasakan dan bersikap dalam hubungan dekat (pasangan/orang terdekat). Pilih angka 1 sampai 7.",
    scale: [
      { value: 1, label: "Sangat Tidak Setuju" },
      { value: 2, label: "Tidak Setuju" },
      { value: 3, label: "Agak Tidak Setuju" },
      { value: 4, label: "Netral" },
      { value: 5, label: "Agak Setuju" },
      { value: 6, label: "Setuju" },
      { value: 7, label: "Sangat Setuju" }
    ],
    items: [
      "Saya khawatir pasangan/orang terdekat saya tidak benar-benar peduli pada saya sebesar saya peduli padanya.",
      "Saya merasa tidak nyaman membuka diri sepenuhnya kepada pasangan/orang terdekat.",
      "Saya sering khawatir pasangan/orang terdekat saya akan meninggalkan saya.",
      "Saya lebih memilih tidak terlalu dekat secara emosional dengan pasangan/orang terdekat.",
      "Saya membutuhkan banyak kepastian bahwa saya benar-benar dicintai atau dihargai.",
      "Saya merasa sulit mengandalkan orang lain dalam hubungan dekat.",
      "Saya takut jika pasangan/orang terdekat mengenal saya yang sebenarnya, ia tidak akan menyukai saya.",
      "Saya merasa gugup ketika orang lain menjadi terlalu dekat secara emosional dengan saya.",
      "Saya sering merasa kesal karena tidak mendapatkan perhatian dan kasih sayang yang cukup.",
      "Saya lebih suka menyimpan perasaan terdalam saya untuk diri sendiri.",
      "Keinginan saya untuk selalu sangat dekat terkadang membuat orang lain menjauh.",
      "Saya berusaha menghindari ketergantungan emosional pada pasangan/orang terdekat."
    ],
    score: function (answers) {
      var anxIdx = [0, 2, 4, 6, 8, 10];
      var avoIdx = [1, 3, 5, 7, 9, 11];
      var anxAvg = Number((anxIdx.reduce(function (s, i) { return s + (answers[i] || 1); }, 0) / 6).toFixed(2));
      var avoAvg = Number((avoIdx.reduce(function (s, i) { return s + (answers[i] || 1); }, 0) / 6).toFixed(2));

      var style = "Secure (Aman)";
      var severity = "normal";
      if (anxAvg >= 4.0 && avoAvg >= 4.0) { style = "Fearful-Avoidant (Cemas & Menghindar)"; severity = "severe"; }
      else if (anxAvg >= 4.0) { style = "Anxious-Preoccupied (Kelekatan Cemas)"; severity = "moderate"; }
      else if (avoAvg >= 4.0) { style = "Dismissive-Avoidant (Kelekatan Menghindar)"; severity = "moderate"; }

      return {
        anxAvg: anxAvg,
        avoAvg: avoAvg,
        display: "Anxiety: " + anxAvg + "/7 | Avoidance: " + avoAvg + "/7",
        level: style,
        severity: severity
      };
    }
  },

  "WHO-5": {
    id: "WHO-5",
    shortName: "WHO-5",
    title: "Indeks Kesejahteraan Psikologis (WHO-5)",
    clientInstruction: "Selama 2 minggu terakhir, seberapa sering Anda merasakan hal-hal berikut?",
    scale: [
      { value: 0, label: "Tidak pernah" },
      { value: 1, label: "Sesekali" },
      { value: 2, label: "Kurang dari separuh waktu" },
      { value: 3, label: "Lebih dari separuh waktu" },
      { value: 4, label: "Sebagian besar waktu" },
      { value: 5, label: "Sepanjang waktu" }
    ],
    items: [
      "Saya merasa ceria dan bersemangat",
      "Saya merasa tenang dan rileks",
      "Saya merasa aktif dan bertenaga",
      "Saya bangun tidur dengan perasaan segar dan cukup istirahat",
      "Kehidupan sehari-hari saya dipenuhi hal-hal yang menarik minat saya"
    ],
    score: function (answers) {
      var raw = answers.reduce(function (a, b) { return a + b; }, 0);
      var pct = raw * 4;
      var level = "Baik";
      var severity = "normal";
      if (pct <= 28) { level = "Sangat Rendah (Indikasi Depresi Klinis)"; severity = "severe"; }
      else if (pct < 50) { level = "Rendah (Perlu Skrining Lanjutan)"; severity = "moderate"; }
      return { raw: raw, total: pct, display: pct + "% (" + raw + "/25)", level: level, severity: severity };
    }
  },

  "PHQ-9": {
    id: "PHQ-9",
    shortName: "PHQ-9",
    title: "Skrining Keparahan Depresi (PHQ-9)",
    clientInstruction: "Selama 2 minggu terakhir, seberapa sering Anda terganggu oleh masalah-masalah berikut?",
    scale: [
      { value: 0, label: "Tidak sama sekali" },
      { value: 1, label: "Beberapa hari" },
      { value: 2, label: "Lebih dari separuh waktu" },
      { value: 3, label: "Hampir setiap hari" }
    ],
    items: [
      "Kurang berminat atau bergairah dalam melakukan apapun",
      "Merasa murung, sedih, atau putus asa",
      "Sulit tidur atau mudah terbangun, atau terlalu banyak tidur",
      "Merasa lelah atau kurang bertenaga",
      "Kurang nafsu makan atau terlalu banyak makan",
      "Kurang percaya diri - atau merasa bahwa Anda adalah orang yang gagal atau telah mengecewakan diri sendiri atau keluarga",
      "Sulit berkonsentrasi pada sesuatu, misalnya membaca atau menonton",
      "Bergerak atau berbicara sangat lambat sehingga orang lain memperhatikannya, atau sebaliknya merasa sangat gelisah sehingga lebih sering bergerak dari biasanya",
      "Merasa lebih baik mati atau ingin melukai diri sendiri dengan cara apapun"
    ],
    score: function (answers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var item9 = answers[8] || 0;
      var level = "Minimal / Normal";
      var severity = "normal";
      if (total >= 20) { level = "Depresi Berat"; severity = "severe"; }
      else if (total >= 15) { level = "Depresi Sedang-Berat"; severity = "severe"; }
      else if (total >= 10) { level = "Depresi Sedang"; severity = "moderate"; }
      else if (total >= 5) { level = "Depresi Ringan"; severity = "mild"; }
      return { total: total, item9: item9, display: total + " / 27", level: level, severity: severity };
    }
  },

  "GAD-7": {
    id: "GAD-7",
    shortName: "GAD-7",
    title: "Skrining Kecemasan Umum (GAD-7)",
    clientInstruction: "Selama 2 minggu terakhir, seberapa sering Anda terganggu oleh masalah-masalah berikut?",
    scale: [
      { value: 0, label: "Tidak sama sekali" },
      { value: 1, label: "Beberapa hari" },
      { value: 2, label: "Lebih dari separuh waktu" },
      { value: 3, label: "Hampir setiap hari" }
    ],
    items: [
      "Merasa gugup, cemas, atau gelisah",
      "Tidak mampu menghentikan atau mengendalikan rasa khawatir",
      "Terlalu mengkhawatirkan berbagai hal",
      "Sulit merasa rileks / santai",
      "Sangat gelisah sehingga sulit untuk duduk diam",
      "Menjadi mudah tersinggung atau cepat marah",
      "Merasa takut seolah-olah sesuatu yang buruk akan terjadi"
    ],
    score: function (answers) {
      var total = answers.reduce(function (a, b) { return a + b; }, 0);
      var level = "Minimal";
      var severity = "normal";
      if (total >= 15) { level = "Kecemasan Berat"; severity = "severe"; }
      else if (total >= 10) { level = "Kecemasan Sedang (Cut-off Klinis)"; severity = "moderate"; }
      else if (total >= 5) { level = "Kecemasan Ringan"; severity = "mild"; }
      return { total: total, display: total + " / 21", level: level, severity: severity };
    }
  },

  "DASS-21": {
    id: "DASS-21",
    shortName: "DASS-21",
    title: "Kondisi Emosional Satu Minggu Terakhir (DASS-21)",
    clientInstruction: "Bacalah setiap pernyataan dan pilih angka 0, 1, 2, atau 3 yang paling menggambarkan kondisi Anda selama satu minggu terakhir.",
    scale: [
      { value: 0, label: "Tidak sesuai / Tidak pernah" },
      { value: 1, label: "Kadang-kadang" },
      { value: 2, label: "Lumayan sering" },
      { value: 3, label: "Sangat sering / Hampir selalu" }
    ],
    items: [
      "Saya merasa sulit untuk menenangkan diri.",
      "Saya menyadari mulut saya terasa kering.",
      "Saya sama sekali tidak dapat merasakan perasaan positif (seperti senang atau gembira).",
      "Saya mengalami kesulitan bernapas (misalnya napas terasa sangat cepat atau sesak tanpa melakukan aktivitas fisik berat).",
      "Saya merasa sulit untuk berinisiatif melakukan sesuatu.",
      "Saya cenderung bereaksi berlebihan terhadap suatu situasi.",
      "Saya merasa gemetar (misalnya pada tangan).",
      "Saya merasa telah menghabiskan banyak energi karena merasa cemas atau gelisah.",
      "Saya mengkhawatirkan situasi di mana saya mungkin menjadi panik dan mempermalukan diri sendiri.",
      "Saya merasa tidak memiliki hal yang dapat diharapkan di masa depan.",
      "Saya mendapati diri saya menjadi gelisah.",
      "Saya merasa sulit untuk bersantai atau rileks.",
      "Saya merasa sedih dan murung.",
      "Saya tidak dapat memaklumi hal apa pun yang menghalangi saya untuk menyelesaikan apa yang sedang saya lakukan.",
      "Saya merasa hampir panik.",
      "Saya tidak mampu merasa antusias terhadap hal apa pun.",
      "Saya merasa diri saya tidak berharga sebagai seorang manusia.",
      "Saya merasa bahwa saya agak mudah tersinggung.",
      "Saya menyadari kerja jantung saya meskipun tidak sedang beraktivitas fisik (misalnya detak jantung meningkat atau berdebar-debar).",
      "Saya merasa takut tanpa alasan yang jelas.",
      "Saya merasa hidup ini tidak berarti."
    ],
    score: function (answers) {
      var dIdx = [2, 4, 9, 12, 15, 16, 20];
      var aIdx = [1, 3, 6, 8, 14, 18, 19];
      var sIdx = [0, 5, 7, 10, 11, 13, 17];

      var rawDep = dIdx.reduce(function (sum, i) { return sum + (answers[i] || 0); }, 0);
      var rawAnx = aIdx.reduce(function (sum, i) { return sum + (answers[i] || 0); }, 0);
      var rawStr = sIdx.reduce(function (sum, i) { return sum + (answers[i] || 0); }, 0);

      var dep = rawDep * 2;
      var anx = rawAnx * 2;
      var str = rawStr * 2;

      var catDep = dep >= 28 ? "Sangat Berat" : dep >= 21 ? "Berat" : dep >= 14 ? "Sedang" : dep >= 10 ? "Ringan" : "Normal";
      var catAnx = anx >= 20 ? "Sangat Berat" : anx >= 15 ? "Berat" : anx >= 10 ? "Sedang" : anx >= 8 ? "Ringan" : "Normal";
      var catStr = str >= 34 ? "Sangat Berat" : str >= 26 ? "Berat" : str >= 19 ? "Sedang" : str >= 15 ? "Ringan" : "Normal";

      var severity = "normal";
      if (dep >= 21 || anx >= 15 || str >= 26) severity = "severe";
      else if (dep >= 14 || anx >= 10 || str >= 19) severity = "moderate";
      else if (dep >= 10 || anx >= 8 || str >= 15) severity = "mild";

      return {
        rawDep: rawDep,
        rawAnx: rawAnx,
        rawStr: rawStr,
        dep: dep,
        anx: anx,
        str: str,
        catDep: catDep,
        catAnx: catAnx,
        catStr: catStr,
        display: "Depresi: " + dep + " (" + catDep + ") | Cemas: " + anx + " (" + catAnx + ") | Stres: " + str + " (" + catStr + ")",
        level: "D:" + catDep + " | A:" + catAnx + " | S:" + catStr,
        severity: severity
      };
    }
  }
};
