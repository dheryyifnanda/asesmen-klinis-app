/* Deterministic six-part clinical analysis.
 * No model calls, no external inference, and no diagnosis generation.
 * Inputs must come from completed, server-saved sessions.
 */
(function (global) {
  "use strict";

  var SECTION_KEYS = [
    "scoringResult",
    "normAndCutoffInterpretation",
    "protocolValidityEvaluation",
    "crossValidationTriangulation",
    "caseConceptualization",
    "clinicalIssuesAndFollowUp"
  ];

  var EXPLORATORY_ONLY = {
    "ACES": true, "POLA-ASUH": true, "BULLYING": true, "KONDISI-TERKINI-25": true
  };
  var DIMENSIONAL_NO_CUTOFF = { "DERS-16": true, "ECR-12": true };

  function text(value) {
    return value === null || value === undefined || value === "" ? "Belum tersedia." : String(value);
  }

  function scoreSubmission(sessionKey, submission, sessionConfig, instruments) {
    var results = {};
    var ids = sessionConfig[sessionKey] && sessionConfig[sessionKey].instruments || [];
    var answers = submission && submission.answers || {};
    ids.forEach(function (id) {
      var instrument = instruments[id], values = answers[id];
      if (!instrument || typeof instrument.score !== "function" || !Array.isArray(values)) return;
      var complete = values.length === (instrument.items || []).length;
      if (instrument.type === "dual-parent") {
        complete = complete && values.every(function (pair) {
          return pair && Number.isFinite(pair.ibu) && Number.isFinite(pair.ayah);
        });
      } else {
        complete = complete && values.every(function (value) {
          return Number.isFinite(value);
        });
      }
      if (!complete) return;
      try {
        if (instrument.type === "bullying") results[id] = instrument.score(values, submission.bullyingContextAnswers || []);
        else results[id] = instrument.score(values);
      } catch (error) {
        results[id] = { scoringError: true, message: "Skoring tidak dapat dihitung; periksa definisi instrumen." };
      }
    });
    return results;
  }

  function generate(input) {
    var data = input || {};
    var completed = Array.isArray(data.completedSessions) ? data.completedSessions : [];
    var submissions = data.submissions || {};
    var sessionConfig = data.sessionConfig || {};
    var instruments = data.instruments || {};
    var scoresBySession = {};
    var allScores = {};
    var validityRows = [];
    var triangulation = [];

    completed.forEach(function (sessionKey) {
      if (!sessionConfig[sessionKey] || !submissions[sessionKey]) return;
      var submission = submissions[sessionKey];
      var scores = scoreSubmission(sessionKey, submission, sessionConfig, instruments);
      scoresBySession[sessionKey] = scores;
      Object.keys(scores).forEach(function (id) { allScores[id] = scores[id]; });
      if (global.ResponseValidityModule) {
        validityRows.push({
          sessionKey: sessionKey,
          result: global.ResponseValidityModule.assessValidity({
            answersByInstrument: submission.answers || {},
            timingByInstrument: (data.timingBySession || {})[sessionKey] || {},
            instrumentsMap: instruments,
            scores: scores
          })
        });
        triangulation = triangulation.concat(
          global.ResponseValidityModule.checkCrossInstrumentConsistency(scores).map(function (note) {
            return sessionKey.toUpperCase() + ": " + note;
          })
        );
      }
    });

    var scoringLines = [];
    Object.keys(scoresBySession).forEach(function (sessionKey) {
      scoringLines.push(sessionKey.toUpperCase() + " — " + (sessionConfig[sessionKey].title || sessionKey));
      var scores = scoresBySession[sessionKey];
      if (!Object.keys(scores).length) scoringLines.push("- Belum ada skor lengkap yang dapat dihitung.");
      Object.keys(scores).forEach(function (id) {
        var score = scores[id] || {};
        var instrument = instruments[id] || {};
        scoringLines.push("- " + (instrument.shortName || id) + ": " +
          text(score.display || score.total) + (score.level ? " — " + score.level : "") +
          (score.scoringError ? " [PERLU PEMERIKSAAN SKOR]" : ""));
      });
    });
    if (!scoringLines.length) scoringLines.push("Belum ada sesi selesai dengan data jawaban tersimpan yang dapat dihitung.");

    var interpretationLines = [];
    Object.keys(allScores).forEach(function (id) {
      var score = allScores[id] || {};
      var instrument = instruments[id] || {};
      interpretationLines.push("- " + (instrument.shortName || id) + ": " +
        (score.level ? score.level : "Skor deskriptif tersedia") +
        (EXPLORATORY_ONLY[id] ? ". Komponen ini diperlakukan deskriptif/eksploratif; jangan gunakan cutoff lokal sebagai norma klinis." :
          DIMENSIONAL_NO_CUTOFF[id] ? ". Gunakan profil dimensi secara deskriptif; jangan menetapkan cutoff klinis atau diagnosis tanpa manual dan validasi populasi yang sesuai." :
          ". Makna skor harus dicocokkan dengan manual, versi, bahasa, populasi normatif, dan aturan cutoff instrumen yang berlaku."));
    });
    if (!interpretationLines.length) interpretationLines.push("Interpretasi belum dapat dibuat karena belum ada skor lengkap.");
    interpretationLines.push("Tidak dibuat norma, cutoff, diagnosis, atau estimasi prevalensi baru oleh modul ini. Bila manual/norma yang tervalidasi tidak tersedia, tuliskan sebagai hasil deskriptif saja.");

    var validityLines = [];
    validityRows.forEach(function (row) {
      validityLines.push(row.sessionKey.toUpperCase() + " — " + row.result.status);
      if (!row.result.flags.length) validityLines.push("- Tidak ada indikator otomatis yang terpicu atau data indikator tidak lengkap. Ini bukan bukti bahwa protokol valid.");
      row.result.flags.forEach(function (flag) {
        validityLines.push("- " + flag.label + ": " + flag.detail + " (perlu klarifikasi; bukan keputusan valid/tidak valid).");
      });
    });
    if (!validityLines.length) validityLines.push("Data waktu pengisian/pola respons belum cukup untuk evaluasi otomatis.");
    validityLines.push("Indikator kecepatan, jawaban seragam, dan konsistensi hanya pemicu tinjauan; tidak menetapkan validitas psikometrik.");

    if (!triangulation.length) triangulation.push("Belum ada ketidaksesuaian lintas-instrumen yang terdeteksi oleh aturan terbatas yang tersedia, atau pasangan instrumen yang relevan belum lengkap. Ini bukan bukti bahwa seluruh data konsisten.");
    triangulation.push("Bandingkan dengan wawancara, observasi, riwayat, fungsi sehari-hari, konteks budaya, dan sumber informasi lain. Perbedaan skor adalah bahan klarifikasi, bukan bukti manipulasi atau ketidakjujuran.");

    var review = data.clinicalReview || {};
    var formulation = [
      "Predisposisi: " + text(review.predisposing),
      "Presipitasi: " + text(review.precipitating),
      "Pemeliharaan: " + text(review.maintaining),
      "Protektif: " + text(review.protectiveCrossVal),
      "Catatan observasi/wawancara: perlu diisi atau diverifikasi oleh konselor."
    ];
    var issues = [];
    if (allScores["PHQ-9"] && Number(allScores["PHQ-9"].item9) >= 1) {
      issues.push("PERLU TINJAUAN KESELAMATAN SEGERA OLEH KONSELOR: respons PHQ-9 butir 9 positif. Lakukan asesmen langsung terstruktur tentang ideasi, intensi, rencana, akses sarana, faktor protektif, dan kebutuhan perlindungan. Skor ini sendiri tidak menetapkan tingkat risiko.");
    }
    Object.keys(allScores).forEach(function (id) {
      var score = allScores[id] || {};
      if (score.scoringError) issues.push(id + ": hasil skoring gagal dihitung dan harus diperiksa sebelum interpretasi.");
    });
    if (!issues.length) issues.push("Belum ada pemicu tindak lanjut khusus dari aturan keselamatan yang tersedia. Tetap lakukan penilaian risiko langsung sesuai konteks klinis; ketiadaan alarm bukan bukti ketiadaan risiko.");
    issues.push("Rencana tindak lanjut ditentukan konselor setelah wawancara, observasi, penilaian kebutuhan, preferensi klien, dan pemeriksaan sumber daya/rujukan yang relevan.");
    issues.push("Draf ini tidak memberikan diagnosis, keputusan terapi, atau keputusan rujukan otomatis.");

    var sections = {};
    sections.scoringResult = scoringLines.join("\n");
    sections.normAndCutoffInterpretation = interpretationLines.join("\n");
    sections.protocolValidityEvaluation = validityLines.join("\n");
    sections.crossValidationTriangulation = triangulation.join("\n");
    sections.caseConceptualization = formulation.join("\n");
    sections.clinicalIssuesAndFollowUp = issues.join("\n");

    var titles = [
      "HASIL SKORING",
      "INTERPRETASI SKOR TERHADAP NORMA & BATASAN KLINIS",
      "EVALUASI VALIDITAS PROTOKOL & KUALITAS RESPONS",
      "VALIDITAS SILANG (TRIANGULASI DATA)",
      "FORMULASI KASUS (CASE CONCEPTUALIZATION)",
      "RUMUSAN MASALAH KLINIS & RENCANA TINDAK LANJUT"
    ];
    var content = SECTION_KEYS.map(function (key, index) {
      return (index + 1) + ". " + titles[index] + "\n" + sections[key];
    }).join("\n\n");

    return {
      clientId: data.clientId || "",
      sessionKey: data.sessionKey || "",
      provider: "Deterministic Rules (Tanpa AI)",
      model: "none",
      status: "draft",
      reviewRequired: true,
      generatedFrom: "completed-session-submissions",
      createdAt: new Date().toISOString(),
      sections: sections,
      content: content
    };
  }

  global.ClinicalDeterministicDraft = {
    SECTION_KEYS: SECTION_KEYS.slice(),
    generate: generate
  };
})(window);
