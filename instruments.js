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
        severity =
