// instruments.js - Bank Soal & Norma Psikometri Klinis (WHO-5, PHQ-9, GAD-7, DASS-21, ACEs, PCL-5)
const INSTRUMENTS = {
  "WHO-5": {
    id: "WHO-5",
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
    score: (answers) => {
      const raw = answers.reduce((a, b) => a + b, 0);
      const pct = raw * 4;
      let level = "Baik";
      let severity = "normal";
      if (pct <= 28) {
        level = "Sangat Rendah (Indikasi Depresi Klinis)";
        severity = "severe";
      } else if (pct < 50) {
        level = "Rendah (Perlu Skrining Lanjutan)";
        severity = "moderate";
      }
      return {
        raw,
        total: pct,
        display: `${pct}% (Skor mentah: ${raw}/25)`,
        level,
        severity
      };
    }
  },

  "PHQ-9": {
    id: "PHQ-9",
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
      "Kurang percaya diri — atau merasa bahwa Anda adalah orang yang gagal atau telah mengecewakan diri sendiri atau keluarga",
      "Sulit berkonsentrasi pada sesuatu, misalnya membaca atau menonton",
      "Bergerak atau berbicara sangat lambat sehingga orang lain memperhatikannya, atau sebaliknya merasa sangat gelisah sehingga lebih sering bergerak dari biasanya",
      "Merasa lebih baik mati atau ingin melukai diri sendiri dengan cara apapun"
    ],
    score: (answers) => {
      const total = answers.reduce((a, b) => a + b, 0);
      const item9 = answers[8] || 0;
      let level = "Minimal / Normal";
      let severity = "normal";
      if (total >= 20) {
        level = "Depresi Berat";
        severity = "severe";
      } else if (total >= 15) {
        level = "Depresi Sedang-Berat";
        severity = "severe";
      } else if (total >= 10) {
        level = "Depresi Sedang";
        severity = "moderate";
      } else if (total >= 5) {
        level = "Depresi Ringan";
        severity = "mild";
      }
      return {
        total,
        item9,
        display: `${total} / 27`,
        level,
        severity
      };
    }
  },

  "GAD-7": {
    id: "GAD-7",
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
    score: (answers) => {
      const total = answers.reduce((a, b) => a + b, 0);
      let level = "Minimal";
      let severity = "normal";
      if (total >= 15) {
        level = "Kecemasan Berat";
        severity = "severe";
      } else if (total >= 10) {
        level = "Kecemasan Sedang (Cut-off Klinis)";
        severity = "moderate";
      } else if (total >= 5) {
        level = "Kecemasan Ringan";
        severity = "mild";
      }
      return {
        total,
        display: `${total} / 21`,
        level,
        severity
      };
    }
  },

  "DASS-21": {
    id: "DASS-21",
    title: "Skala Depresi, Kecemasan & Stres (DASS-21)",
    clientInstruction: "Bacalah setiap pernyataan dan pilih angka yang menggambarkan seberapa sesuai pernyataan tersebut dengan kondisi Anda selama seminggu terakhir.",
    scale: [
      { value: 0, label: "Tidak sesuai sama sekali" },
      { value: 1, label: "Sesuai sampai tingkat tertentu / kadang-kadang" },
      { value: 2, label: "Sesuai sampai batas yang dapat dipertimbangkan / sering" },
      { value: 3, label: "Sangat sesuai / hampir setiap saat" }
    ],
    items: [
      "Saya merasa sulit untuk menenangkan diri",
      "Saya menyadari mulut saya terasa kering",
      "Saya sama sekali tidak dapat merasakan perasaan positif",
      "Saya mengalami kesulitan bernapas (misalnya napas cepat atau terengah-engah tanpa aktivitas fisik)",
      "Saya merasa sulit untuk meningkatkan inisiatif dalam melakukan sesuatu",
      "Saya cenderung bereaksi berlebihan terhadap suatu situasi",
      "Saya merasakan gemetar (misalnya pada tangan)",
      "Saya merasa menggunakan banyak energi untuk cemas",
      "Saya khawatir terhadap situasi di mana saya mungkin menjadi panik dan mempermalukan diri sendiri",
      "Saya merasa tidak ada hal yang dapat diharapkan di masa depan",
      "Saya mendapati diri saya menjadi gelisah",
      "Saya merasa sulit untuk bersantai",
      "Saya merasa sedih dan tertekan",
      "Saya tidak dapat memaklumi hal apapun yang menghalangi saya menyelesaikan apa yang sedang saya lakukan",
      "Saya merasa hampir panik",
      "Saya tidak merasa antusias terhadap hal apapun",
      "Saya merasa diri saya tidak berharga sebagai seorang manusia",
      "Saya merasa bahwa saya agak mudah tersinggung",
      "Saya menyadari kerja jantung saya walaupun tidak melakukan aktivitas fisik (misalnya detak jantung meningkat)",
      "Saya merasa takut tanpa alasan yang jelas",
      "Saya merasa hidup ini tidak berarti"
    ],
    score: (answers) => {
      const dIdx = [2, 4, 9, 12, 15, 16, 20];
      const aIdx = [1, 3, 6, 8, 14, 18, 19];
      const sIdx = [0, 5, 7, 10, 11, 13, 17];

      const dep = dIdx.reduce((sum, i) => sum + (answers[i] || 0), 0) * 2;
      const anx = aIdx.reduce((sum, i) => sum + (answers[i] || 0), 0) * 2;
      const str = sIdx.reduce((sum, i) => sum + (answers[i] || 0), 0) * 2;

      const catDep = dep >= 28 ? "Sangat Berat" : dep >= 21 ? "Berat" : dep >= 14 ? "Sedang" : dep >= 10 ? "Ringan" : "Normal";
      const catAnx = anx >= 20 ? "Sangat Berat" : anx >= 15 ? "Berat" : anx >= 10 ? "Sedang" : anx >= 8 ? "Ringan" : "Normal";
      const catStr = str >= 34 ? "Sangat Berat" : str >= 26 ? "Berat" : str >= 19 ? "Sedang" : str >= 15 ? "Ringan" : "Normal";

      let severity = "normal";
      if (dep >= 21 || anx >= 15 || str >= 26) {
        severity = "severe";
      } else if (dep >= 14 || anx >= 10 || str >= 19) {
        severity = "moderate";
      } else if (dep >= 10 || anx >= 8 || str >= 15) {
        severity = "mild";
      }

      return {
        dep,
        anx,
        str,
        catDep,
        catAnx,
        catStr,
        display: `Depresi: ${dep} (${catDep}) | Cemas: ${anx} (${catAnx}) | Stres: ${str} (${catStr})`,
        level: `D:${catDep} • A:${catAnx} • S:${catStr}`,
        severity
      };
    }
  },

  "ACEs": {
    id: "ACEs",
    title: "Pengalaman Masa Kecil (ACEs)",
    clientInstruction: "Sebelum ulang tahun Anda yang ke-18, apakah Anda pernah mengalami hal-hal berikut di dalam lingkungan keluarga/rumah tangga?",
    scale: [
      { value: 0, label: "Tidak" },
      { value: 1, label: "Ya" }
    ],
    items: [
      "Orang tua atau orang dewasa di rumah sering memaki, menghina, merendahkan, atau membuat Anda takut secara fisik",
      "Orang tua atau orang dewasa di rumah sering mendorong, mencengkeram, menampar, melempar sesuatu, atau memukul Anda hingga membekas",
      "Orang dewasa atau orang yang berusia minimal 5 tahun lebih tua menyentuh tubuh Anda secara seksual atau memaksa Anda melakukan kontak seksual",
      "Anda sering merasa tidak ada seorang pun di keluarga yang mencintai Anda atau menganggap Anda penting/istimewa",
      "Anda sering merasa tidak memiliki cukup makanan, memakai pakaian kotor, atau tidak ada yang melindungi Anda",
      "Orang tua Anda berpisah atau bercerai",
      "Ibu atau ibu tiri Anda sering didorong, dicengkeram, ditampar, dilempari benda, dipukul, atau diancam dengan senjata",
      "Anda tinggal bersama seseorang yang merupakan peminum alkohol berat atau pengguna narkoba",
      "Anggota rumah tangga mengalami depresi, gangguan jiwa, atau pernah mencoba bunuh diri",
      "Anggota rumah tangga pernah masuk penjara"
    ],
    score: (answers) => {
      const total = answers.reduce((a, b) => a + b, 0);
      let level = "Risiko Rendah (0)";
      let severity = "normal";
      if (total >= 4) {
        level = "Risiko Tinggi Trauma Perkembangan (≥4)";
        severity = "severe";
      } else if (total >= 1) {
        level = "Paparan Trauma Masa Kecil (1–3)";
        severity = "moderate";
      }
      return {
        total,
        display: `${total} / 10`,
        level,
        severity
      };
    }
  },

  "PCL-5": {
    id: "PCL-5",
    title: "Skrining Gejala Pasca-Trauma (PCL-5)",
    clientInstruction: "Mengingat pengalaman yang sangat menekan/traumatis di masa lalu, seberapa terganggu Anda oleh masalah berikut selama 1 bulan terakhir?",
    scale: [
      { value: 0, label: "Tidak sama sekali" },
      { value: 1, label: "Sedikit" },
      { value: 2, label: "Cukup" },
      { value: 3, label: "Sangat" },
      { value: 4, label: "Luar biasa berat" }
    ],
    items: [
      "Ingatan yang berulang, mengganggu, dan tidak diinginkan tentang pengalaman menekan tersebut",
      "Mimpi buruk yang berulang tentang pengalaman menekan tersebut",
      "Tiba-tiba merasa atau bertindak seolah-olah pengalaman tersebut terjadi kembali (flashback)",
      "Merasa sangat kesal/tertekan ketika sesuatu mengingatkan Anda pada pengalaman tersebut",
      "Mengalami reaksi fisik yang kuat (jantung berdebar, sulit bernapas, berkeringat) saat teringat pengalaman tersebut",
      "Menghindari ingatan, pikiran, atau perasaan yang berkaitan dengan pengalaman tersebut",
      "Menghindari pengingat eksternal (orang, tempat, percakapan, aktivitas, benda, atau situasi)",
      "Kesulitan mengingat bagian penting dari pengalaman menekan tersebut",
      "Memiliki keyakinan negatif yang kuat tentang diri sendiri, orang lain, atau dunia",
      "Menyalahkan diri sendiri atau orang lain secara berlebihan atas terjadinya pengalaman tersebut",
      "Memiliki perasaan negatif yang kuat secara terus-menerus seperti takut, ngeri, marah, bersalah, atau malu",
      "Kehilangan minat pada aktivitas yang sebelumnya Anda nikmati",
      "Merasa jauh atau terasing dari orang lain",
      "Kesulitan merasakan emosi positif (tidak mampu merasa bahagia atau sayang)",
      "Perilaku mudah marah, ledakan amarah, atau bertindak agresif",
      "Mengambil terlalu banyak risiko atau melakukan hal-hal yang dapat membahayakan diri sendiri",
      "Menjadi sangat waspada, berjaga-jaga, atau siaga berlebihan",
      "Merasa mudah kaget atau terkejut",
      "Kesulitan berkonsentrasi",
      "Kesulitan untuk tertidur atau tetap tertidur"
    ],
    score: (answers) => {
      const total = answers.reduce((a, b) => a + b, 0);
      const clusterB = answers.slice(0, 5).reduce((a, b) => a + b, 0);
      const clusterC = answers.slice(5, 7).reduce
