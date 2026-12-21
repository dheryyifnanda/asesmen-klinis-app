/* Orisinal alternative exploratory forms. Registered for counselor review only.
 * All instruments remain disabled and are not respondent-routable until
 * separate clinical, psychometric, legal, safety, and release approval.
 */
(function registerExploratoryAlternatives(root) {
  "use strict";
  var STATUS_LABEL = "Eksploratif, belum tervalidasi";
  var FREQUENCY_0_4 = [
    { value: 0, label: "Tidak pernah" },
    { value: 1, label: "Jarang" },
    { value: 2, label: "Kadang-kadang" },
    { value: 3, label: "Sering" },
    { value: 4, label: "Hampir selalu" }
  ];
  var yesNo = [{ value: "yes", label: "Ya" }, { value: "no", label: "Tidak" }];
  var instruments = {
    "P3K-10": {
      id: "P3K-10", title: "Paket Pengalaman Perundungan dan Keamanan",
      session: "Sesi 2", status: STATUS_LABEL, enabled: false, respondentVisible: false,
      administration: "self-report-structured", scoring: "none",
      instruction: "Jawab berdasarkan 12 bulan terakhir. Anda boleh melewati pertanyaan atau menghentikan pengisian. Jawaban digunakan untuk membantu percakapan dan pemeriksaan keselamatan oleh konselor, bukan untuk memberi label atau diagnosis.",
      items: [
        { id: "P3K_01", text: "Apakah seseorang berulang kali melakukan tindakan yang membuat Anda merasa direndahkan atau tidak aman?", responseType: "single", options: yesNo },
        { id: "P3K_02", text: "Apakah seseorang berulang kali mengucilkan, menyebarkan rumor, atau mengajak orang lain menjauhi Anda?", responseType: "single", options: yesNo },
        { id: "P3K_03", text: "Apakah seseorang mengancam, mendorong, memukul, merusak barang, atau melakukan tindakan fisik terhadap Anda?", responseType: "single", options: yesNo, safetyFlagOn: ["yes"] },
        { id: "P3K_04", text: "Apakah orang yang melakukan tindakan tersebut memiliki kuasa, dukungan kelompok, atau posisi yang membuat Anda sulit membela diri?", responseType: "single", options: yesNo },
        { id: "P3K_05", text: "Seberapa sering tindakan tersebut terjadi dalam periode yang Anda ingat?", responseType: "frequency", options: [
          { value: "never", label: "Tidak pernah" }, { value: "once", label: "Satu kali" },
          { value: "2-3_times", label: "2–3 kali" }, { value: "monthly", label: "Sekitar sebulan sekali" },
          { value: "weekly_or_more", label: "Sekitar setiap minggu atau lebih sering" }
        ] },
        { id: "P3K_06", text: "Apakah Anda menerima pesan, unggahan, penyebaran gambar, atau ancaman digital yang tidak Anda inginkan?", responseType: "single", options: yesNo, safetyFlagOn: ["yes"] },
        { id: "P3K_07", text: "Di mana kejadian berlangsung? Pilih semua yang sesuai.", responseType: "location-multi", options: [
          { value: "school", label: "Sekolah/kampus" }, { value: "work", label: "Tempat kerja" },
          { value: "home", label: "Rumah/keluarga" }, { value: "community", label: "Komunitas/pertemanan" },
          { value: "public", label: "Ruang publik" }, { value: "online", label: "Internet/media sosial" },
          { value: "other", label: "Tempat lain" }, { value: "unsure", label: "Tidak yakin" }
        ] },
        { id: "P3K_08", text: "Dampak apa yang Anda rasakan? Pilih semua yang sesuai.", responseType: "multi-select", options: [
          { value: "safety_current", label: "Saat ini saya merasa tidak aman atau terancam" },
          { value: "sleep", label: "Tidur terganggu" }, { value: "concentration", label: "Konsentrasi terganggu" },
          { value: "avoidance", label: "Menghindari tempat/kegiatan/orang tertentu" },
          { value: "social", label: "Hubungan atau kegiatan sosial terganggu" },
          { value: "none", label: "Tidak ada dampak yang ingin saya laporkan" }
        ], safetyFlagOn: ["safety_current"] },
        { id: "P3K_09", text: "Apakah tindakan tersebut masih berlangsung atau Anda memperkirakan dapat terjadi lagi?", responseType: "single", options: yesNo, safetyFlagOn: ["yes"], alertLevel: "priority" },
        { id: "P3K_10", text: "Apakah ada orang atau tempat yang saat ini dapat membantu menjaga keselamatan Anda?", responseType: "single", options: [
          { value: "yes", label: "Ya" }, { value: "no", label: "Tidak" }, { value: "unsure", label: "Belum yakin" }
        ] }
      ],
      alertPolicy: "Tanpa skor. Jawaban Ya pada P3K_03/P3K_06, pilihan safety_current pada P3K_08, atau Ya pada P3K_09 membuat tanda tinjauan keselamatan konselor. P3K_09 diberi prioritas tindak lanjut. Jawaban Tidak/Belum yakin pada P3K_10 membuat tanda kesenjangan dukungan. Tanda adalah permintaan tinjauan manusia, bukan penilaian risiko otomatis atau notifikasi darurat.",
      validate: validateP3K,
      summarize: summarizeP3K
    },
    "PRP-12": {
      id: "PRP-12", title: "Paket Relasi Pengasuhan", session: "Sesi 2",
      status: STATUS_LABEL, enabled: false, respondentVisible: false,
      administration: "frequency-self-report", scoring: "separate-positive-and-concern-indicators",
      instruction: "Pilih satu pengasuh dan satu periode (saat ini atau ingatan masa tumbuh-kembang). Jangan mencampur periode. Gunakan skala frekuensi 0–4; pertanyaan boleh dilewati.",
      scale: FREQUENCY_0_4,
      items: [
        "Pengasuh ini menunjukkan perhatian terhadap keadaan saya.",
        "Pengasuh ini berusaha memahami alasan di balik perasaan atau tindakan saya.",
        "Saya dapat meminta bantuan kepada pengasuh ini ketika membutuhkannya.",
        "Pengasuh ini mendengarkan penjelasan saya sebelum mengambil kesimpulan.",
        "Perbedaan pendapat dapat dibicarakan tanpa penghinaan.",
        "Pengasuh ini menghargai privasi yang sesuai dengan usia dan situasi saya.",
        "Aturan yang diterapkan dijelaskan dengan alasan yang dapat saya pahami.",
        "Saya diberi kesempatan mengambil keputusan yang sesuai dengan kemampuan saya.",
        "Ketika aturan dilanggar, konsekuensi disampaikan secara jelas dan proporsional.",
        "Saya sering merasa direndahkan atau dipermalukan oleh pengasuh ini.",
        "Saya merasa harus menyembunyikan kesulitan karena takut pada reaksi pengasuh ini.",
        "Saya merasa aman menyampaikan bahwa saya tidak setuju atau tidak nyaman."
      ].map(function (text, index) { return { id: "PRP_" + String(index + 1).padStart(2, "0"), text: text, responseType: "frequency-0-4" }; }),
      groups: [
        { id: "support", label: "Dukungan, komunikasi, dan rasa aman", itemIndexes: [0,1,2,3,4,5,6,7,8,11] },
        { id: "concerns", label: "Pengalaman merendahkan/ketakutan", itemIndexes: [9,10] }
      ],
      validate: validateFrequency,
      summarize: function (answers) { return summarizeSeparated(this, answers); }
    },
    "KSR-8": {
      id: "KSR-8", title: "Paket Kebutuhan, Dukungan, dan Rencana",
      session: "Sesi 10/13", status: STATUS_LABEL, enabled: false, respondentVisible: false,
      administration: "frequency-self-report", scoring: "separate-resources-and-barrier",
      instruction: "Pikirkan 30 hari terakhir. Gunakan skala frekuensi 0–4 untuk pernyataan. Pertanyaan tentang hambatan ditampilkan terpisah; tidak digabungkan dengan dukungan positif.",
      scale: FREQUENCY_0_4,
      items: [
        "Saya memiliki seseorang yang bersedia mendengarkan tanpa menghakimi.",
        "Saya dapat menyampaikan kebutuhan emosional kepada orang yang saya percaya.",
        "Saya mengetahui tempat atau orang yang dapat membantu kebutuhan praktis saya.",
        "Saya dapat memperoleh informasi yang saya perlukan untuk mengambil keputusan.",
        "Saya mengetahui cara mengakses layanan bantuan yang relevan.",
        "Ada hambatan biaya, jarak, waktu, stigma, atau privasi yang menyulitkan saya memperoleh bantuan.",
        "Saya dapat menyebutkan satu langkah realistis yang ingin saya lakukan berikutnya.",
        "Saya mengetahui bentuk dukungan yang paling sesuai dengan pilihan dan kebutuhan saya."
      ].map(function (text, index) { return { id: "KSR_" + String(index + 1).padStart(2, "0"), text: text, responseType: "frequency-0-4" }; }),
      groups: [
        { id: "resources", label: "Sumber daya dan dukungan", itemIndexes: [0,1,2,3,4,6,7] },
        { id: "barrier", label: "Hambatan akses dukungan", itemIndexes: [5] }
      ],
      validate: validateFrequency,
      summarize: function (answers) { return summarizeSeparated(this, answers); }
    },
    "PRPS-8": {
      id: "PRPS-8", title: "Panduan Riwayat Pengalaman Sulit",
      session: "Sesi 2/25", status: STATUS_LABEL, enabled: false, respondentVisible: false,
      administration: "narrative-interview", scoring: "none",
      instruction: "Panduan percakapan naratif untuk responden dewasa tentang pengalaman sebelum usia 18 tahun. Jawab dengan kata-kata Anda sendiri; Anda boleh melewati pertanyaan, tidak menjelaskan detail, atau menghentikan percakapan kapan pun.",
      items: [
        "Siapa saja orang dewasa yang berperan penting dalam merawat atau mendampingi Anda ketika tumbuh?",
        "Bagaimana Anda biasanya memperoleh perhatian, perlindungan, dan bantuan saat mengalami kesulitan?",
        "Adakah pengalaman di rumah, sekolah, atau lingkungan yang membuat Anda merasa tidak aman atau terancam?",
        "Adakah pengalaman ketika kebutuhan dasar, perawatan, atau perlindungan yang Anda perlukan tidak tersedia?",
        "Adakah pengalaman perlakuan yang melanggar batas tubuh, privasi, atau kehendak Anda yang ingin Anda bicarakan?",
        "Apakah pengalaman masa lalu masih memengaruhi perasaan, hubungan, atau aktivitas Anda saat ini?",
        "Hal apa yang membantu Anda bertahan atau merasa lebih aman pada masa tersebut?",
        "Apakah ada topik yang ingin Anda bahas lebih lanjut, atau justru tidak ingin dibahas saat ini?"
      ].map(function (text, index) { return { id: "PRPS_" + String(index + 1).padStart(2, "0"), text: text, responseType: "free-text", optional: true, maxLength: 4000 }; }),
      validate: validateNarrative,
      summarize: summarizeNarrative
    },
    "PRNT-8": {
      id: "PRNT-8", title: "Panduan Refleksi Naratif Terstruktur",
      session: "Sesi 25", status: STATUS_LABEL, enabled: false, respondentVisible: false,
      administration: "narrative-reflection", scoring: "none",
      instruction: "Gunakan situasi nyata yang dipilih responden dan jawab dengan kata-kata sendiri. Responden boleh menjawab singkat, melewati pertanyaan, atau menghentikan pengisian.",
      items: [
        "Ceritakan satu situasi baru-baru ini yang cukup menyita pikiran Anda.",
        "Apa yang menurut Anda paling penting untuk dipahami orang lain tentang situasi tersebut?",
        "Perasaan apa yang muncul ketika situasi itu terjadi?",
        "Kebutuhan apa yang belum terpenuhi atau paling ingin Anda perhatikan?",
        "Pilihan apa saja yang sempat Anda pertimbangkan?",
        "Apa yang membuat suatu pilihan terasa lebih mudah atau lebih sulit dilakukan?",
        "Siapa atau hal apa yang dapat membantu Anda menghadapi situasi tersebut?",
        "Langkah kecil apa yang ingin Anda pertimbangkan setelah percakapan ini?"
      ].map(function (text, index) { return { id: "PRNT_" + String(index + 1).padStart(2, "0"), text: text, responseType: "free-text", optional: true, maxLength: 4000 }; }),
      validate: validateNarrative,
      summarize: summarizeNarrative
    }
  };

  function validateFrequency(answers) {
    if (!Array.isArray(answers) || answers.length !== this.items.length) return { ok: false, message: "Jumlah jawaban tidak sesuai." };
    var invalid = [], answered = 0;
    answers.forEach(function (value, index) {
      if (value === null || value === undefined || value === "") return;
      if (!Number.isInteger(value) || value < 0 || value > 4) invalid.push(this.items[index].id);
      else answered++;
    }, this);
    return { ok: invalid.length === 0, answeredCount: answered, missingCount: answers.length - answered, invalidItemIds: invalid };
  }
  function summarizeSeparated(instrument, answers) {
    var validation = validateFrequency.call(instrument, answers);
    if (!validation.ok) return { ok: false, validation: validation };
    var groups = {};
    instrument.groups.forEach(function (group) {
      var values = group.itemIndexes.map(function (index) { return answers[index]; }).filter(function (value) { return Number.isInteger(value); });
      groups[group.id] = {
        id: group.id, label: group.label, answeredCount: values.length, totalItems: group.itemIndexes.length,
        mean: values.length ? Number((values.reduce(function (sum, value) { return sum + value; }, 0) / values.length).toFixed(2)) : null,
        itemResponses: group.itemIndexes.map(function (index) { return { id: instrument.items[index].id, value: answers[index] ?? null }; })
      };
    });
    return { ok: true, numericScoreAvailable: false, groups: groups, totalScore: null, overallMean: null,
      interpretation: "Ringkasan deskriptif terpisah; kelompok dukungan dan hambatan tidak digabungkan. Tidak ada cut-off atau diagnosis." };
  }
  function validateNarrative(answers) {
    if (!Array.isArray(answers) || answers.length !== this.items.length) return { ok: false, message: "Jumlah jawaban tidak sesuai." };
    var invalid = [], answered = 0;
    answers.forEach(function (value, index) {
      if (value === null || value === undefined || value === "") return;
      if (typeof value !== "string" || value.length > this.items[index].maxLength) invalid.push(this.items[index].id);
      else if (value.trim()) answered++;
    }, this);
    return { ok: invalid.length === 0, answeredCount: answered, skippedCount: answers.length - answered, invalidItemIds: invalid };
  }
  function summarizeNarrative(answers) {
    var validation = validateNarrative.call(this, answers);
    if (!validation.ok) return { ok: false, validation: validation };
    return { ok: true, numericScoreAvailable: false, answeredCount: validation.answeredCount, skippedCount: validation.skippedCount,
      responses: this.items.map(function (item, index) { return { id: item.id, response: typeof answers[index] === "string" ? answers[index] : "" }; }),
      interpretation: "Ringkasan naratif untuk ditinjau manusia; bukan skor, diagnosis, atau bukti terjadinya peristiwa." };
  }
  function validateP3K(answers) {
    if (!answers || typeof answers !== "object" || Array.isArray(answers)) return { ok: false, message: "Jawaban P3K-10 harus berupa objek per butir." };
    var invalid = [], answered = 0;
    this.items.forEach(function (item) {
      var value = answers[item.id];
      if (value === null || value === undefined || value === "") return;
      if (item.responseType === "single" || item.responseType === "frequency") {
        if (!item.options.some(function (option) { return option.value === value; })) invalid.push(item.id);
        else answered++;
      } else if (item.responseType === "multi" || item.responseType === "location-multi" || item.responseType === "multi-select") {
        var allowed = item.options.map(function (option) { return option.value; });
        if (!Array.isArray(value) || value.some(function (entry) { return !allowed.includes(entry); }) ||
            new Set(value).size !== value.length ||
            (value.includes("none") && value.length > 1)) invalid.push(item.id);
        else answered++;
      }
    });
    return { ok: invalid.length === 0, answeredCount: answered, missingCount: this.items.length - answered, invalidItemIds: invalid };
  }
  function summarizeP3K(answers) {
    var validation = validateP3K.call(this, answers);
    if (!validation.ok) return { ok: false, validation: validation };
    var reasons = [], priority = false;
    var value = function (id) { return answers[id]; };
    if (value("P3K_03") === "yes") reasons.push("Pengungkapan tindakan/ancaman fisik (P3K_03)");
    if (value("P3K_06") === "yes") reasons.push("Pengungkapan ancaman/konten digital tidak diinginkan (P3K_06)");
    if (Array.isArray(value("P3K_08")) && value("P3K_08").includes("safety_current")) reasons.push("Responden melaporkan merasa tidak aman saat ini (P3K_08)");
    if (value("P3K_09") === "yes") { reasons.push("Tindakan masih berlangsung atau diperkirakan berulang (P3K_09)"); priority = true; }
    if (value("P3K_10") === "no" || value("P3K_10") === "unsure") reasons.push("Dukungan keselamatan belum tersedia/jelas (P3K_10)");
    return { ok: true, numericScoreAvailable: false, score: null, totalScore: null,
      requiresCounselorReview: reasons.length > 0, counselorAlert: reasons.length ? {
        status: "pending_human_review", priority: priority ? "priority" : "review",
        reasons: reasons, aiAutoDiagnosis: false, automatedRiskClassification: false
      } : null,
      answeredCount: validation.answeredCount, missingCount: validation.missingCount,
      responses: this.items.map(function (item) { return { id: item.id, response: answers[item.id] ?? null }; }),
      interpretation: "Tanpa skor. Tanda hanya meminta tinjauan konselor; bukan penilaian risiko otomatis. Jika ada ancaman yang sedang berlangsung, konselor perlu menghubungi klien sesuai protokol keselamatan yang berlaku." };
  }

  var catalog = Object.freeze({
    version: "1.0.0-disabled-review",
    label: STATUS_LABEL,
    enabled: false,
    respondentVisible: false,
    instruments: Object.freeze(instruments),
    instrumentIds: Object.freeze(Object.keys(instruments)),
    get: function (id) { return instruments[id] || null; },
    validate: function (id, answers) {
      var instrument = instruments[id];
      return instrument ? instrument.validate.call(instrument, answers) : { ok: false, message: "Instrumen tidak terdaftar." };
    },
    summarize: function (id, answers) {
      var instrument = instruments[id];
      return instrument ? instrument.summarize.call(instrument, answers) : { ok: false, message: "Instrumen tidak terdaftar." };
    }
  });
  root.ExploratoryAlternativeCatalog = catalog;
})(typeof window !== "undefined" ? window : globalThis);
