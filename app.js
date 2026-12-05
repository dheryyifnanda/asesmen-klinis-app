// app.js - Portal Klien 3 Sesi, Kunci Nama Lengkap, Skoring Otomatis, Rekomendasi Intervensi & Cetak PDF
const CLINICIAN_PIN = "1611"; // Ganti PIN konselor di sini

const SESSION_CONFIG = {
  sesi1: {
    key: "sesi1",
    label: "Sesi 1",
    title: "Trauma & Regulasi",
    subtitle: "DERS-16, LEC-5 & PCL-5",
    instruments: ["DERS-16", "LEC-5", "PCL-5"]
  },
  sesi2: {
    key: "sesi2",
    label: "Sesi 2",
    title: "Perkembangan & Relasi",
    subtitle: "ACEs, Pola Asuh, Bullying & ECR-12",
    instruments: ["ACES", "POLA-ASUH", "BULLYING", "ECR-12"]
  },
  sesi3: {
    key: "sesi3",
    label: "Sesi 3",
    title: "Kondisi Terkini",
    subtitle: "WHO-5, PHQ-9, GAD-7 & DASS-21",
    instruments: ["WHO-5", "PHQ-9", "GAD-7", "DASS-21"]
  }
};

const state = {
  meta: {
    clientName: "",
    normalizedClientName: "",
    ageGender: "",
    eduJob: "",
    activeSessionKey: "sesi1",
    examiner: ""
  },
  // Sesi 1 terbuka di awal; Sesi 2 & 3 terkunci sampai konselor mengizinkan atau klien membuka sesi
  sessionAccess: {
    sesi1: true,
    sesi2: false,
    sesi3: false
  },
  // Menyimpan sesi yang sudah selesai diisi per nama klien ternormalisasi: { "nama klien": ["sesi1"] }
  completedByClient: {},
  // Ketika klien mengetik nama lengkap & memulai sesi yang diizinkan, sesi lain dikunci pada alur klien
  lockedOtherSessionsForClient: false,
  selectedIds: ["DERS-16", "LEC-5", "PCL-5"],
  queue: [],
  currentIndex: 0,
  answers: {},
  bullyingContextAnswers: ["", "", "", ""],
  clinicianUnlocked: false,
  lastComputed: null
};

const el = (id) => document.getElementById(id);

function normalizeName(name) {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showView(viewName) {
  ["portal", "consent", "quiz", "done", "clinician"].forEach((v) => {
    el(`view-${v}`).classList.toggle("hidden", v !== viewName);
  });

  const subtitles = {
    portal: "Portal Klien • Sesi 1 Terbuka, Sesi 2 & 3 Terkunci",
    consent: `Mode Klien • ${SESSION_CONFIG[state.meta.activeSessionKey]?.label || "Sesi"}`,
    quiz: `Mode Klien • Pengisian ${SESSION_CONFIG[state.meta.activeSessionKey]?.label || "Sesi"}`,
    done: "Mode Klien • Sesi Selesai",
    clinician: "Dashboard Konselor • Kontrol Sesi, Skoring & Cetak PDF"
  };
  el("mode-subtitle").textContent = subtitles[viewName] || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function isSessionAllowedForClient(sessionKey, normName) {
  const doneList = normName ? state.completedByClient[normName] || [] : [];

  // Jika klien sudah pernah menyelesaikan Sesi 1 dan konselor mengizinkan Sesi 2:
  if (sessionKey === "sesi2") {
    return state.sessionAccess.sesi2 && doneList.includes("sesi1") && !doneList.includes("sesi2");
  }
  // Jika klien sudah pernah menyelesaikan Sesi 2 dan konselor mengizinkan Sesi 3:
  if (sessionKey === "sesi3") {
    return state.sessionAccess.sesi3 && doneList.includes("sesi2") && !doneList.includes("sesi3");
  }
  // Sesi 1 terbuka di awal selama belum selesai untuk nama tersebut (atau diizinkan ulang oleh konselor)
  if (sessionKey === "sesi1") {
    return state.sessionAccess.sesi1 && (!doneList.includes("sesi1") || state.lockedOtherSessionsForClient === false);
  }
  return false;
}

function renderSessionCards() {
  const grid = el("session-cards-grid");
  grid.innerHTML = "";

  const currentNorm = normalizeName(el("client-full-name").value);
  const doneList = currentNorm ? state.completedByClient[currentNorm] || [] : [];

  ["sesi1", "sesi2", "sesi3"].forEach((key) => {
    const cfg = SESSION_CONFIG[key];
    const isCompleted = doneList.includes(key);
    const isAllowed = isSessionAllowedForClient(key, currentNorm) && !isCompleted;

    let statusLabel = "Terkunci";
    let statusClass = "bg-slate-100 text-slate-500 border-slate-200";
    let cardClass = "border-slate-200 bg-slate-50/60 opacity-80";
    let btnClass = "bg-slate-200 text-slate-500 cursor-not-allowed";
    let btnText = "Terkunci";

    if (isCompleted) {
      statusLabel = "Selesai Diisi";
      statusClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
      cardClass = "border-emerald-200 bg-emerald-50/30";
      btnClass = "bg-emerald-600 text-white cursor-not-allowed";
      btnText = "Sudah Selesai";
    } else if (isAllowed) {
      statusLabel = "Terbuka untuk Diisi";
      statusClass = "bg-cornflower-light text-cornflower-deep border-cornflower-soft";
      cardClass = "border-cornflower bg-white shadow-sm";
      btnClass = "bg-cornflower hover:bg-cornflower-dark text-white cursor-pointer";
      btnText = `Mulai ${cfg.label} →`;
    }

    const card = document.createElement("div");
    card.className = `rounded-2xl border p-4 flex flex-col justify-between gap-4 transition ${cardClass}`;
    card.innerHTML = `
      <div>
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-cornflower-deep">${cfg.label}</span>
          <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${statusClass}">
            ${statusLabel}
          </span>
        </div>
        <h3 class="text-base font-bold text-slate-900">${cfg.title}</h3>
        <p class="text-xs text-slate-500 mt-1">${cfg.subtitle}</p>
      </div>
      <button
        type="button"
        data-session-key="${key}"
        ${isAllowed ? "" : "disabled"}
        class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition ${btnClass}"
      >
        ${btnText}
      </button>
    `;

    const btn = card.querySelector("button");
    if (isAllowed) {
      btn.addEventListener("click", () => handleSelectSession(key));
    }

    grid.appendChild(card);
  });
}

function handleSelectSession(sessionKey) {
  const rawName = el("client-full-name").value.trim();
  const normName = normalizeName(rawName);

  if (!rawName) {
    el("portal-error").textContent = "Silakan masukkan Nama Lengkap Anda terlebih dahulu sebelum membuka sesi.";
    el("portal-error").classList.remove("hidden");
    return;
  }

  // Jika nama sudah terkunci pada sesi aktif tertentu, cegah pergantian ke sesi lain
  if (
    state.lockedOtherSessionsForClient &&
    state.meta.normalizedClientName &&
    state.meta.normalizedClientName !== "" &&
    sessionKey !== state.meta.activeSessionKey
  ) {
    el("portal-error").textContent = `Akses untuk ${rawName} hanya dibuka pada ${SESSION_CONFIG[state.meta.activeSessionKey].label}. Sesi lainnya terkunci.`;
    el("portal-error").classList.remove("hidden");
    return;
  }

  if (!isSessionAllowedForClient(sessionKey, normName)) {
    el("portal-error").textContent = `${SESSION_CONFIG[sessionKey].label} belum terbuka atau sudah selesai diisi.`;
    el("portal-error").classList.remove("hidden");
    return;
  }

  el("portal-error").classList.add("hidden");

  // Catat nama lengkap & kunci sesi lainnya untuk alur pengisian klien ini
  state.meta.clientName = rawName;
  state.meta.normalizedClientName = normName;
  state.meta.ageGender = el("client-age-gender").value.trim();
  state.meta.eduJob = el("client-edu-job").value.trim();
  state.meta.activeSessionKey = sessionKey;
  state.lockedOtherSessionsForClient = true;

  // Tutup akses sesi lain secara otomatis pada portal klien
  ["sesi1", "sesi2", "sesi3"].forEach((k) => {
    if (k !== sessionKey) {
      state.sessionAccess[k] = false;
    }
  });

  state.selectedIds = [...SESSION_CONFIG[sessionKey].instruments];
  el("consent-session-badge").textContent = `${SESSION_CONFIG[sessionKey].label}: ${SESSION_CONFIG[sessionKey].title}`;
  el("consent-client-name").textContent = rawName;
  el("consent-checkbox").checked = false;
  el("consent-error").classList.add("hidden");
  showView("consent");
}

function buildQuestionQueue() {
  const queue = [];
  state.answers = {};
  state.bullyingContextAnswers = ["", "", "", ""];

  state.selectedIds.forEach((id, secIdx) => {
    const inst = INSTRUMENTS[id];
    if (!inst) return;

    if (inst.type === "dual-parent") {
      state.answers[id] = inst.items.map(() => ({ ibu: null, ayah: null }));
    } else {
      state.answers[id] = Array(inst.items.length).fill(null);
    }

    inst.items.forEach((qText, idx) => {
      queue.push({
        kind: inst.type === "dual-parent" ? "dual-parent" : "standard",
        instrumentId: id,
        itemIndex: idx,
        questionText: qText,
        scale: inst.scale,
        instruction: inst.clientInstruction,
        sectionTitle: `Bagian ${secIdx + 1}: ${inst.title}`
      });
    });

    if (inst.type === "bullying") {
      queue.push({
        kind: "bullying-context",
        instrumentId: id,
        itemIndex: inst.items.length,
        questionText: "Pertanyaan Kontekstual (Diisi Bila Ada Pengalaman Perundungan — Boleh Dikosongkan Jika Tidak Pernah)",
        questions: inst.contextualQuestions,
        instruction: "Tuliskan jawaban singkat pada poin yang relevan dengan pengalaman Anda.",
        sectionTitle: `Bagian ${secIdx + 1}: ${inst.title}`
      });
    }
  });

  state.queue = queue;
  state.currentIndex = 0;
}

function renderCurrentQuestion() {
  const item = state.queue[state.currentIndex];
  if (!item) return;

  const total = state.queue.length;
  const pct = Math.round(((state.currentIndex + 1) / total) * 100);

  el("quiz-section-badge").textContent = item.sectionTitle;
  el("quiz-progress-text").textContent = `Langkah ${state.currentIndex + 1} dari ${total} (${pct}%)`;
  el("quiz-progress-bar").style.width = `${pct}%`;
  el("quiz-instruction").textContent = item.instruction;
  el("quiz-question-text").textContent =
    item.kind === "bullying-context"
      ? item.questionText
      : `${item.itemIndex + 1}. ${item.questionText}`;

  const optionsBox = el("quiz-options");
  optionsBox.innerHTML = "";

  if (item.kind === "standard") {
    const currentAnswer = state.answers[item.instrumentId][item.itemIndex];
    item.scale.forEach((opt) => {
      const isSelected = currentAnswer === opt.value;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `w-full text-left px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 transition cursor-pointer ${
        isSelected
          ? "bg-cornflower border-cornflower text-white font-semibold shadow-sm"
          : "bg-white border-slate-200 hover:border-cornflower hover:bg-cornflower-light/50 text-slate-800"
      }`;

      btn.innerHTML = `
        <span class="text-sm">${opt.label}</span>
        <span class="text-xs px-2.5 py-0.5 rounded-full ${
          isSelected ? "bg-white/20 text-white" : "bg-cornflower-light text-cornflower-deep font-semibold"
        }">
          ${opt.value}
        </span>
      `;

      btn.addEventListener("click", () => {
        state.answers[item.instrumentId][item.itemIndex] = opt.value;
        renderCurrentQuestion();
      });

      optionsBox.appendChild(btn);
    });

    el("btn-next-question").disabled = currentAnswer === null;
  } else if (item.kind === "dual-parent") {
    const currentPair = state.answers[item.instrumentId][item.itemIndex] || { ibu: null, ayah: null };

    ["ibu", "ayah"].forEach((role) => {
      const roleLabel = role === "ibu" ? "Figur Ibu (atau Pengganti Ibu)" : "Figur Ayah (atau Pengganti Ayah)";
      const block = document.createElement("div");
      block.className = "p-4 rounded-xl border border-cornflower-soft bg-cornflower-light/40 space-y-2.5";
      block.innerHTML = `<div class="text-xs font-bold uppercase tracking-wider text-cornflower-deep">${roleLabel}</div>`;

      const grid = document.createElement("div");
      grid.className = "grid grid-cols-2 sm:grid-cols-4 gap-2";

      item.scale.forEach((opt) => {
        const selected = currentPair[role] === opt.value;
        const b = document.createElement("button");
        b.type = "button";
        b.className = `px-3 py-2.5 rounded-xl border text-xs font-medium text-center transition cursor-pointer ${
          selected
            ? "bg-cornflower border-cornflower text-white font-bold shadow-sm"
            : "bg-white border-slate-200 hover:border-cornflower text-slate-700"
        }`;
        b.textContent = `${opt.value} — ${opt.label}`;
        b.addEventListener("click", () => {
          state.answers[item.instrumentId][item.itemIndex][role] = opt.value;
          renderCurrentQuestion();
        });
        grid.appendChild(b);
      });

      block.appendChild(grid);
      optionsBox.appendChild(block);
    });

    el("btn-next-question").disabled = currentPair.ibu === null || currentPair.ayah === null;
  } else if (item.kind === "bullying-context") {
    item.questions.forEach((qLabel, qIdx) => {
      const wrap = document.createElement("div");
      wrap.className = "space-y-1";
      wrap.innerHTML = `
        <label class="block text-xs font-semibold text-slate-700">${qLabel}</label>
        <input
          type="text"
          value="${escapeHtml(state.bullyingContextAnswers[qIdx])}"
          placeholder="Tulis jawaban singkat atau kosongkan..."
          class="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-cornflower text-sm"
        />
      `;
      wrap.querySelector("input").addEventListener("input", (e) => {
        state.bullyingContextAnswers[qIdx] = e.target.value;
      });
      optionsBox.appendChild(wrap);
    });
    el("btn-next-question").disabled = false;
  }

  el("btn-prev-question").disabled = state.currentIndex === 0;
  el("btn-next-question").textContent =
    state.currentIndex === total - 1 ? "Selesai & Kirim ✓" : "Berikutnya →";
}

function completeActiveSession() {
  const norm = state.meta.normalizedClientName;
  const activeKey = state.meta.activeSessionKey;
  if (norm && activeKey) {
    if (!state.completedByClient[norm]) state.completedByClient[norm] = [];
    if (!state.completedByClient[norm].includes(activeKey)) {
      state.completedByClient[norm].push(activeKey);
    }
  }
  renderSessionCards();
  showView("done");
}

function computeScores() {
  const results = {};
  state.selectedIds.forEach((id) => {
    const inst = INSTRUMENTS[id];
    if (!inst) return;
    if (inst.type === "dual-parent") {
      results[id] = inst.score(state.answers[id] || []);
    } else if (inst.type === "bullying") {
      const ans = (state.answers[id] || []).map((v) => (v === null ? 0 : v));
      results[id] = inst.score(ans, state.bullyingContextAnswers);
    } else {
      const ans = (state.answers[id] || []).map((v) => (v === null ? 0 : v));
      results[id] = inst.score(ans);
    }
  });
  return results;
}

function generateInterventions(scores) {
  const alerts = [];
  const recs = [];

  if (scores["PHQ-9"] && scores["PHQ-9"].item9 >= 1) {
    alerts.push({
      type: "critical",
      title: "PERINGATAN RISIKO KRITIS (PHQ-9 Item 9 ≥ 1)",
      detail:
        "Klien melaporkan adanya pikiran untuk mati atau menyakiti diri sendiri. Prioritaskan asesmen risiko bunuh diri mendalam, penyusunan Safety Plan, dan dukungan/rujukan darurat."
    });
  }

  const highPcl = scores["PCL-5"] && scores["PCL-5"].total >= 31;
  const modPcl = scores["PCL-5"] && scores["PCL-5"].total >= 20;
  const highAce = scores["ACES"] && scores["ACES"].total >= 4;
  const modAce = scores["ACES"] && scores["ACES"].total >= 1;
  const highBully = scores["BULLYING"] && scores["BULLYING"].total >= 8;
  const highParentNeg = scores["POLA-ASUH"] && scores["POLA-ASUH"].severity === "severe";
  const highDers = scores["DERS-16"] && scores["DERS-16"].total >= 56;

  const severeDistress =
    highDers ||
    (scores["DASS-21"] && scores["DASS-21"].severity === "severe") ||
    (scores["PHQ-9"] && scores["PHQ-9"].severity === "severe") ||
    (scores["GAD-7"] && scores["GAD-7"].severity === "severe");

  const moderateDistress =
    (scores["DERS-16"] && scores["DERS-16"].severity === "moderate") ||
    (scores["DASS-21"] && scores["DASS-21"].severity === "moderate") ||
    (scores["PHQ-9"] && scores["PHQ-9"].severity === "moderate") ||
    (scores["GAD-7"] && scores["GAD-7"].severity === "moderate");

  if (highPcl || modPcl || highAce || highDers) {
    alerts.push({
      type: "warning",
      title: "PERHATIAN KLINIS: REGULASI EMOSI / TRAUMA / RIWAYAT MASA LALU",
      detail:
        "Terdeteksi indikasi disregulasi emosi, gejala stres pasca-trauma, atau paparan pengalaman buruk masa lalu. Utamakan stabilisasi dan regulasi emosi sebelum eksplorasi mendalam."
    });
  }

  if (highPcl || severeDistress || highAce) {
    recs.push({
      phase: "Prioritas 1 • Fase Stabilisasi & Regulasi Emosi",
      focus: "Memperkuat kapasitas regulasi emosi dan keamanan afektif klien.",
      actions: [
        "Psikoedukasi respons emosi/trauma secara normalisasi dan suportif.",
        "Latihan grounding sensorik, pernapasan teratur, dan pemetaan pemicu (triggers).",
        "Penyusunan rencana koping dan pengamanan (safety plan) harian."
      ]
    });
  }

  if (highPcl) {
    recs.push({
      phase: "Prioritas 2 • Intervensi Berfokus Trauma (Setelah Stabil)",
      focus: "Pemrosesan memori dan keyakinan terkait trauma secara bertahap setelah regulasi emosi cukup stabil.",
      actions: [
        "Pertimbangkan pendekatan Trauma-Focused CBT atau intervensi pemrosesan trauma sesuai kompetensi klinis.",
        "Evaluasi perkembangan klaster intrusi, penghindaran, kognisi/mood, dan hiperarousal."
      ]
    });
  }

  if (
    (scores["PHQ-9"] && scores["PHQ-9"].total >= 10) ||
    (scores["GAD-7"] && scores["GAD-7"].total >= 10) ||
    moderateDistress
  ) {
    recs.push({
      phase: "Intervensi Gejala Afektif, Kecemasan & Regulasi",
      focus: "Menangani kelelahan emosional, kecemasan, dan hambatan aktivitas harian.",
      actions: [
        "Behavioral Activation bertahap untuk penurunan minat/energi atau suasana hati tertekan.",
        "Cognitive Restructuring (CBT) atau Acceptance & Commitment Therapy (ACT) untuk kecemasan/ruminasi."
      ]
    });
  }

  if (highAce || modAce || highParentNeg || highBully || (scores["ECR-12"] && scores["ECR-12"].severity !== "normal")) {
    recs.push({
      phase: "Eksplorasi Pola Kelekatan, Pola Asuh & Relasi",
      focus: "Mengaitkan pengalaman masa kecil, pola asuh orang tua/perundungan, dan pola kelekatan dalam relasi saat ini.",
      actions: [
        "Eksplorasi skema diri, batas relasional (boundaries), dan pola kelekatan secara bertahap.",
        "Penguatan keterampilan komunikasi asertif dan dukungan sosial yang sehat."
      ]
    });
  }

  if (scores["WHO-5"] && scores["WHO-5"].total < 50 && recs.length === 0) {
    recs.push({
      phase: "Penguatan Kesejahteraan Psikologis (Well-being)",
      focus: "Skor kesejahteraan berada di bawah ambang optimal (<50%).",
      actions: [
        "Psikoedukasi rutinitas pemulihan, kualitas tidur, dan pemantauan kondisi harian."
      ]
    });
  }

  if (severeDistress || highPcl) {
    recs.push({
      phase: "Pertimbangan Kolaborasi / Rujukan Medis",
      focus: "Evaluasi kebutuhan dukungan farmakoterapi atau konsultasi multidisiplin.",
      actions: [
        "Pertimbangkan rujukan/konsultasi ke psikiater apabila gejala berat menetap atau mengganggu fungsi dasar."
      ]
    });
  }

  if (recs.length === 0) {
    recs.push({
      phase: "Pemeliharaan & Konseling Suportif",
      focus: "Skor instrumen yang diujikan berada dalam rentang normal/rendah.",
      actions: [
        "Fokus pada klarifikasi tujuan sesi, penguatan koping adaptif, dan pemeliharaan kesejahteraan."
      ]
    });
  }

  return { alerts, recs };
}

function severityBadgeClass(sev) {
  if (sev === "severe") return "bg-red-100 text-red-800 border-red-200";
  if (sev === "moderate") return "bg-amber-100 text-amber-800 border-amber-200";
  if (sev === "mild") return "bg-cornflower-light text-cornflower-deep border-cornflower-soft";
  return "bg-emerald-50 text-emerald-700 border-emerald-200";
}

function renderClinicianReport() {
  const scores = computeScores();
  const { alerts, recs } = generateInterventions(scores);
  state.lastComputed = { scores, alerts, recs, timestamp: new Date().toLocaleString("id-ID") };

  const clientLabel = state.meta.clientName || "Belum Ada Klien Terdaftar";
  const sessLabel = SESSION_CONFIG[state.meta.activeSessionKey]?.label || "-";
  const doneList = state.meta.normalizedClientName
    ? state.completedByClient[state.meta.normalizedClientName] || []
    : [];

  el("clinician-client-status").textContent = `Klien: ${clientLabel} • Sesi Aktif: ${sessLabel} • Selesai: ${doneList.length ? doneList.join(", ").toUpperCase() : "Belum ada"}`;
  el("report-client-title").textContent = clientLabel;
  el("report-meta").textContent = [
    `Sesi: ${sessLabel}`,
    `Waktu: ${state.lastComputed.timestamp}`,
    state.meta.ageGender ? `Usia/JK: ${state.meta.ageGender}` : "",
    state.meta.eduJob ? `Pendidikan/Pekerjaan: ${state.meta.eduJob}` : ""
  ]
    .filter(Boolean)
    .join(" • ");

  const alertBox = el("clinical-alerts");
  alertBox.innerHTML = "";
  alerts.forEach((a) => {
    const isCrit = a.type === "critical";
    const div = document.createElement("div");
    div.className = `p-4 rounded-2xl border ${
      isCrit ? "bg-red-50 border-red-300 text-red-900" : "bg-amber-50 border-amber-300 text-amber-900"
    }`;
    div.innerHTML = `
      <div class="font-bold text-sm">${a.title}</div>
      <p class="text-xs mt-1 leading-relaxed">${a.detail}</p>
    `;
    alertBox.appendChild(div);
  });

  const grid = el("score-cards-grid");
  grid.innerHTML = "";
  Object.entries(scores).forEach(([id, sc]) => {
    const inst = INSTRUMENTS[id];
    const card = document.createElement("div");
    card.className = "bg-white border border-cornflower-soft rounded-2xl p-4 shadow-sm space-y-2";
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-bold text-cornflower-deep">${inst.shortName || id}</span>
          <h4 class="text-sm font-bold text-slate-900">${inst.title}</h4>
        </div>
        <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${severityBadgeClass(sc.severity)}">
          ${sc.level}
        </span>
      </div>
      <p class="text-xs font-semibold text-slate-700 pt-1">Hasil: ${sc.display}</p>
    `;
    grid.appendChild(card);
  });

  const recBox = el("intervention-recommendations");
  recBox.innerHTML = "";
  recs.forEach((r) => {
    const item = document.createElement("div");
    item.className = "p-4 rounded-xl bg-cornflower-light/50 border border-cornflower-soft space-y-1.5";
    item.innerHTML = `
      <div class="text-sm font-bold text-cornflower-deep">${r.phase}</div>
      <p class="text-xs text-slate-700 leading-relaxed">${r.focus}</p>
      <ul class="list-disc list-inside text-xs text-slate-700 space-y-1 pt-1">
        ${r.actions.map((act) => `<li>${act}</li>`).join("")}
      </ul>
    `;
    recBox.appendChild(item);
  });
}

function buildPrintableDocument() {
  if (!state.lastComputed) renderClinicianReport();
  const { scores, alerts, recs } = state.lastComputed;
  const m = state.meta;
  const obsNotes = el("clinician-observation-notes").value.trim();

  const renderScaleCells = (scaleValues, selectedVal) => {
    return scaleValues
      .map((val) => {
        const isSel = selectedVal === val;
        return `<td style="text-align:center; width:34px;">${
          isSel ? `<span class="circle-selected">${val}</span>` : `<span>${val}</span>`
        }</td>`;
      })
      .join("");
  };

  let sectionsHtml = "";
  state.selectedIds.forEach((id, secIdx) => {
    const inst = INSTRUMENTS[id];
    const ansList = state.answers[id] || [];
    if (!inst) return;

    if (inst.type === "dual-parent") {
      sectionsHtml += `
        <div class="print-avoid-break" style="margin-top:12px;">
          <h3 style="font-size:10.5pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <p style="font-size:8pt; color:#475569; margin-bottom:4px;">
            0 = Tidak Pernah | 1 = Jarang | 2 = Sering | 3 = Selalu
          </p>
          <table class="clinical-table">
            <thead>
              <tr>
                <th rowspan="2" style="width:28px; text-align:center;">No</th>
                <th rowspan="2">Pernyataan Pengasuhan</th>
                <th colspan="4" style="text-align:center;">Figur Ibu</th>
                <th colspan="4" style="text-align:center;">Figur Ayah</th>
              </tr>
              <tr>
                <th style="text-align:center;">0</th><th style="text-align:center;">1</th><th style="text-align:center;">2</th><th style="text-align:center;">3</th>
                <th style="text-align:center;">0</th><th style="text-align:center;">1</th><th style="text-align:center;">2</th><th style="text-align:center;">3</th>
              </tr>
            </thead>
            <tbody>
              ${inst.items
                .map((q, i) => {
                  const pair = ansList[i] || {};
                  return `
                    <tr>
                      <td style="text-align:center;">${i + 1}</td>
                      <td>${escapeHtml(q)}</td>
                      ${renderScaleCells([0, 1, 2, 3], pair.ibu)}
                      ${renderScaleCells([0, 1, 2, 3], pair.ayah)}
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else if (id === "ACES") {
      sectionsHtml += `
        <div class="print-avoid-break" style="margin-top:12px;">
          <h3 style="font-size:10.5pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <table class="clinical-table">
            <thead>
              <tr>
                <th style="width:28px; text-align:center;">No</th>
                <th>Pertanyaan (Sebelum Usia 18 Tahun)</th>
                <th style="width:58px; text-align:center;">Ya (1)</th>
                <th style="width:66px; text-align:center;">Tidak (0)</th>
              </tr>
            </thead>
            <tbody>
              ${inst.items
                .map((q, i) => {
                  const val = ansList[i];
                  return `
                    <tr>
                      <td style="text-align:center;">${i + 1}</td>
                      <td>${escapeHtml(q)}</td>
                      <td style="text-align:center;">${val === 1 ? `<span class="circle-selected">Ya</span>` : "Ya"}</td>
                      <td style="text-align:center;">${val === 0 ? `<span class="circle-selected">Tdk</span>` : "Tidak"}</td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      `;
    } else {
      const scaleVals = inst.scale.map((s) => s.value);
      const scaleLegend = inst.scale.map((s) => `${s.value} = ${s.label}`).join(" | ");
      sectionsHtml += `
        <div style="margin-top:12px;">
          <h3 style="font-size:10.5pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <p style="font-size:8pt; color:#475569; margin-bottom:4px;">${escapeHtml(scaleLegend)}</p>
          <table class="clinical-table">
            <thead>
              <tr>
                <th style="width:28px; text-align:center;">No</th>
                <th>Pernyataan</th>
                ${scaleVals.map((v) => `<th style="width:32px; text-align:center;">${v}</th>`).join("")}
              </tr>
            </thead>
            <tbody>
              ${inst.items
                .map((q, i) => `
                  <tr>
                    <td style="text-align:center;">${i + 1}</td>
                    <td>${escapeHtml(q)}</td>
                    ${renderScaleCells(scaleVals, ansList[i])}
                  </tr>
                `)
                .join("")}
            </tbody>
          </table>
          ${
            inst.type === "bullying"
              ? `
                <div class="print-avoid-break" style="border:1px solid #94A3B8; padding:8px 10px; border-radius:4px; margin-top:6px;">
                  <div style="font-weight:700; font-size:8.5pt; margin-bottom:4px;">Pertanyaan Kontekstual Pengalaman Perundungan:</div>
                  ${inst.contextualQuestions
                    .map(
                      (cq, idx) => `
                      <div style="font-size:8.5pt; margin-bottom:4px;">
                        <div><strong>${escapeHtml(cq)}</strong></div>
                        <div style="padding-left:10px;">Jawaban: ${escapeHtml(state.bullyingContextAnswers[idx] || "-")}</div>
                      </div>
                    `
                    )
                    .join("")}
                </div>
              `
              : ""
          }
        </div>
      `;
    }
  });

  const scoreRowsHtml = Object.entries(scores)
    .map(
      ([id, sc]) => `
        <tr>
          <td><strong>${escapeHtml(id)}</strong></td>
          <td>${escapeHtml(INSTRUMENTS[id]?.title || id)}</td>
          <td><strong>${escapeHtml(sc.display)}</strong></td>
          <td><strong>${escapeHtml(sc.level)}</strong></td>
        </tr>
      `
    )
    .join("");

  const printHtml = `
    <div>
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #6495ED; padding-bottom:6px; margin-bottom:10px;">
        <div>
          <div style="font-size:12pt; font-weight:800; color:#1E3A8A;">LEMBAR ASESMEN PRAKTIK PROFESI PSIKOLOGI</div>
          <div style="font-size:9.5pt; font-weight:700; color:#0F172A;">${escapeHtml(SESSION_CONFIG[m.activeSessionKey]?.label || "")} — ${escapeHtml(SESSION_CONFIG[m.activeSessionKey]?.title || "")}</div>
        </div>
        <div style="border:1.5px solid #DC2626; color:#DC2626; font-weight:800; font-size:8.5pt; padding:3px 8px; border-radius:4px;">
          RAHASIA
        </div>
      </div>

      <table class="clinical-table">
        <tbody>
          <tr>
            <td style="width:22%; background:#EEF4FF;"><strong>Nama Klien</strong></td>
            <td style="width:28%;">${escapeHtml(m.clientName || "-")}</td>
            <td style="width:22%; background:#EEF4FF;"><strong>Sesi</strong></td>
            <td style="width:28%;">${escapeHtml(SESSION_CONFIG[m.activeSessionKey]?.label || "-")}</td>
          </tr>
          <tr>
            <td style="background:#EEF4FF;"><strong>Usia / Jenis Kelamin</strong></td>
            <td>${escapeHtml(m.ageGender || "-")}</td>
            <td style="background:#EEF4FF;"><strong>Tanggal Cetak</strong></td>
            <td>${escapeHtml(new Date().toLocaleDateString("id-ID"))}</td>
          </tr>
          <tr>
            <td style="background:#EEF4FF;"><strong>Pendidikan / Pekerjaan</strong></td>
            <td colspan="3">${escapeHtml(m.eduJob || "-")}</td>
          </tr>
        </tbody>
      </table>

      ${sectionsHtml}

      <div class="print-page-break">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #6495ED; padding-bottom:6px; margin-bottom:10px;">
          <div>
            <div style="font-size:11.5pt; font-weight:800; color:#1E3A8A;">DOKUMEN INTERNAL PEMERIKSA — REKAPITULASI &amp; INTERVENSI</div>
            <div style="font-size:8.5pt; color:#475569;">Klien: ${escapeHtml(m.clientName || "-")}</div>
          </div>
          <div style="border:1.5px solid #DC2626; color:#DC2626; font-weight:800; font-size:8.5pt; padding:3px 8px; border-radius:4px;">
            RAHASIA
          </div>
        </div>

        ${
          alerts.length
            ? `
              <div style="border:1.5px solid #DC2626; background:#FEF2F2; padding:8px 10px; border-radius:4px; margin-bottom:10px;">
                <div style="font-weight:800; color:#991B1B; font-size:9pt;">PERINGATAN KLINIS:</div>
                ${alerts
                  .map(
                    (al) => `<div style="font-size:8.5pt; color:#7F1D1D; margin-top:3px;"><strong>• ${escapeHtml(al.title)}:</strong> ${escapeHtml(al.detail)}</div>`
                  )
                  .join("")}
              </div>
            `
            : ""
        }

        <table class="clinical-table">
          <thead>
            <tr>
              <th>Instrumen</th>
              <th>Aspek</th>
              <th>Skor</th>
              <th>Interpretasi</th>
            </tr>
          </thead>
          <tbody>${scoreRowsHtml}</tbody>
        </table>

        <div class="print-avoid-break" style="margin-top:10px; border:1px solid #6495ED; border-radius:6px; padding:8px 10px; background:#F8FAFC;">
          <div style="font-weight:800; font-size:9.5pt; color:#1E3A8A; margin-bottom:4px;">
            Rekomendasi Arah Intervensi Klinis
          </div>
          ${recs
            .map(
              (r) => `
                <div style="margin-bottom:6px; font-size:8.5pt;">
                  <div style="font-weight:700;">${escapeHtml(r.phase)}</div>
                  <div>${escapeHtml(r.focus)}</div>
                  <ul style="margin:2px 0 0 16px;">
                    ${r.actions.map((act) => `<li>${escapeHtml(act)}</li>`).join("")}
                  </ul>
                </div>
              `
            )
            .join("")}
        </div>

        <div class="print-avoid-break" style="margin-top:10px; border:1px solid #64748B; border-radius:6px; padding:8px 10px; min-height:80px;">
          <div style="font-weight:700; font-size:9pt; color:#1E3A8A; margin-bottom:4px;">
            Catatan Observasi Klinis &amp; Prioritas Tindak Lanjut Pemeriksa
          </div>
          <div style="font-size:9pt; white-space:pre-wrap;">${escapeHtml(obsNotes || " ")}</div>
        </div>
      </div>
    </div>
  `;

  el("print-report-container").innerHTML = printHtml;
}

function buildSummaryText() {
  if (!state.lastComputed) return "";
  const { scores, alerts, recs, timestamp } = state.lastComputed;
  let txt = `RINGKASAN ASESMEN KLINIS\nKlien: ${state.meta.clientName || "-"}\nSesi: ${SESSION_CONFIG[state.meta.activeSessionKey]?.label || "-"}\nWaktu: ${timestamp}\n\n`;

  if (alerts.length) {
    txt += `PERINGATAN:\n`;
    alerts.forEach((a) => {
      txt += `- ${a.title}: ${a.detail}\n`;
    });
    txt += `\n`;
  }

  txt += `SKOR:\n`;
  Object.entries(scores).forEach(([id, sc]) => {
    txt += `- ${id}: ${sc.display} (${sc.level})\n`;
  });

  txt += `\nREKOMENDASI INTERVENSI:\n`;
  recs.forEach((r) => {
    txt += `- ${r.phase}: ${r.focus}\n`;
  });

  return txt.trim();
}

function openClinicianDashboard() {
  showView("clinician");
  if (state.clinicianUnlocked) {
    el("clinician-auth-box").classList.add("hidden");
    el("clinician-report-panel").classList.remove("hidden");
    renderClinicianReport();
  } else {
    el("clinician-auth-box").classList.remove("hidden");
    el("clinician-report-panel").classList.add("hidden");
    el("clinician-pin-input").value = "";
    el("pin-error").classList.add("hidden");
  }
}

// Event Listeners
el("client-full-name").addEventListener("input", renderSessionCards);

el("btn-back-portal").addEventListener("click", () => {
  renderSessionCards();
  showView("portal");
});

el("btn-begin-quiz").addEventListener("click", () => {
  if (!el("consent-checkbox").checked) {
    el("consent-error").classList.remove("hidden");
    return;
  }
  el("consent-error").classList.add("hidden");
  buildQuestionQueue();
  renderCurrentQuestion();
  showView("quiz");
});

el("btn-prev-question").addEventListener("click", () => {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    renderCurrentQuestion();
  }
});

el("btn-next-question").addEventListener("click", () => {
  if (state.currentIndex < state.queue.length - 1) {
    state.currentIndex += 1;
    renderCurrentQuestion();
  } else {
    completeActiveSession();
  }
});

el("btn-back-to-portal").addEventListener("click", () => {
  renderSessionCards();
  showView("portal");
});

el("btn-done-to-clinician").addEventListener("click", openClinicianDashboard);
el("btn-open-clinician").addEventListener("click", openClinicianDashboard);

el("btn-cancel-pin").addEventListener("click", () => {
  renderSessionCards();
  showView("portal");
});

el("btn-verify-pin").addEventListener("click", () => {
  if (el("clinician-pin-input").value === CLINICIAN_PIN) {
    state.clinicianUnlocked = true;
    el("pin-error").classList.add("hidden");
    el("clinician-auth-box").classList.add("hidden");
    el("clinician-report-panel").classList.remove("hidden");
    renderClinicianReport();
  } else {
    el("pin-error").classList.remove("hidden");
  }
});

function allowSessionFromClinician(targetKey) {
  state.sessionAccess = {
    sesi1: targetKey === "sesi1",
    sesi2: targetKey === "sesi2",
    sesi3: targetKey === "sesi3"
  };
  state.meta.activeSessionKey = targetKey;
  state.lockedOtherSessionsForClient = false;
  renderSessionCards();
  renderClinicianReport();
  alert(`${SESSION_CONFIG[targetKey].label} kini diizinkan untuk klien (${state.meta.clientName || "nama yang diinput"}) dan sesi lainnya dikunci.`);
}

el("btn-allow-sesi1").addEventListener("click", () => allowSessionFromClinician("sesi1"));
el("btn-allow-sesi2").addEventListener("click", () => allowSessionFromClinician("sesi2"));
el("btn-allow-sesi3").addEventListener("click", () => allowSessionFromClinician("sesi3"));

el("btn-reset-locks").addEventListener("click", () => {
  state.sessionAccess = { sesi1: true, sesi2: false, sesi3: false };
  state.lockedOtherSessionsForClient = false;
  state.meta.activeSessionKey = "sesi1";
  renderSessionCards();
  renderClinicianReport();
});

el("btn-print-pdf").addEventListener("click", () => {
  buildPrintableDocument();
  window.print();
});

el("btn-copy-summary").addEventListener("click", async () => {
  const summary = buildSummaryText();
  try {
    await navigator.clipboard.writeText(summary);
    el("btn-copy-summary").textContent = "Tersalin ✓";
    setTimeout(() => {
      el("btn-copy-summary").textContent = "Salin Ringkasan";
    }, 2000);
  } catch {
    alert("Gagal menyalin otomatis.");
  }
});

el("btn-share-wa").addEventListener("click", () => {
  const summary = buildSummaryText();
  window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, "_blank", "noopener,noreferrer");
});

// Init
renderSessionCards();
showView("portal");
