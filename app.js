// app.js - Alur Klien, Skoring Otomatis & Rekomendasi Intervensi Klinis
const CLINICIAN_PIN = "1234"; // Ganti sesuai kebutuhan (atau pindahkan validasi ke Cloudflare Function)

const state = {
  clientCode: "",
  sessionNote: "",
  selectedIds: ["WHO-5", "PHQ-9", "GAD-7", "DASS-21"],
  queue: [], // Array of { instrumentId, itemIndex, questionText, scale, instruction, sectionTitle }
  currentIndex: 0,
  answers: {}, // { "PHQ-9": [0, 1, ...] }
  clinicianUnlocked: false,
  lastComputed: null
};

const el = (id) => document.getElementById(id);

function showView(viewName) {
  ["setup", "consent", "quiz", "done", "clinician"].forEach((v) => {
    el(`view-${v}`).classList.toggle("hidden", v !== viewName);
  });

  const subtitles = {
    setup: "Standar Psikometri Internasional • Mode Persiapan",
    consent: "Mode Klien • Lembar Persetujuan",
    quiz: "Mode Klien • Pengisian Kuesioner",
    done: "Mode Klien • Selesai",
    clinician: "Dashboard Klinisi • Skoring & Intervensi"
  };
  el("mode-subtitle").textContent = subtitles[viewName] || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderInstrumentSelector() {
  const container = el("instrument-selector");
  container.innerHTML = "";

  Object.values(INSTRUMENTS).forEach((inst) => {
    const checked = state.selectedIds.includes(inst.id);
    const card = document.createElement("label");
    card.className = `flex items-start gap-3 p-3.5 rounded-xl border transition cursor-pointer ${
      checked
        ? "border-cornflower bg-cornflower-light/70"
        : "border-slate-200 bg-white hover:border-cornflower-soft"
    }`;

    card.innerHTML = `
      <input
        type="checkbox"
        data-inst-id="${inst.id}"
        ${checked ? "checked" : ""}
        class="mt-1 w-4 h-4 accent-[#6495ED] rounded cursor-pointer"
      />
      <div class="flex-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-bold text-slate-900">${inst.id}</span>
          <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-cornflower-soft text-cornflower-deep">
            ${inst.items.length} item
          </span>
        </div>
        <p class="text-xs text-slate-600 mt-0.5">${inst.title}</p>
      </div>
    `;

    card.querySelector("input").addEventListener("change", (e) => {
      const id = e.target.getAttribute("data-inst-id");
      if (e.target.checked) {
        if (!state.selectedIds.includes(id)) state.selectedIds.push(id);
      } else {
        state.selectedIds = state.selectedIds.filter((x) => x !== id);
      }
      renderInstrumentSelector();
      updateSelectedItemCount();
    });

    container.appendChild(card);
  });

  updateSelectedItemCount();
}

function updateSelectedItemCount() {
  const total = state.selectedIds.reduce((sum, id) => {
    return sum + (INSTRUMENTS[id] ? INSTRUMENTS[id].items.length : 0);
  }, 0);
  el("selected-item-count").textContent = total;
}

function buildQuestionQueue() {
  const queue = [];
  state.answers = {};

  state.selectedIds.forEach((id, secIdx) => {
    const inst = INSTRUMENTS[id];
    if (!inst) return;
    state.answers[id] = Array(inst.items.length).fill(null);

    inst.items.forEach((qText, idx) => {
      queue.push({
        instrumentId: id,
        itemIndex: idx,
        questionText: qText,
        scale: inst.scale,
        instruction: inst.clientInstruction,
        sectionTitle: `Bagian ${secIdx + 1}: ${inst.title}`
      });
    });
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
  el("quiz-progress-text").textContent = `Pertanyaan ${state.currentIndex + 1} dari ${total} (${pct}%)`;
  el("quiz-progress-bar").style.width = `${pct}%`;
  el("quiz-instruction").textContent = item.instruction;
  el("quiz-question-text").textContent = `${item.itemIndex + 1}. ${item.questionText}`;

  const currentAnswer = state.answers[item.instrumentId][item.itemIndex];
  const optionsBox = el("quiz-options");
  optionsBox.innerHTML = "";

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
        Skor ${opt.value}
      </span>
    `;

    btn.addEventListener("click", () => {
      state.answers[item.instrumentId][item.itemIndex] = opt.value;
      renderCurrentQuestion();
    });

    optionsBox.appendChild(btn);
  });

  el("btn-prev-question").disabled = state.currentIndex === 0;
  el("btn-next-question").disabled = currentAnswer === null;
  el("btn-next-question").textContent =
    state.currentIndex === total - 1 ? "Selesai & Kirim ✓" : "Berikutnya →";
}

function computeScores() {
  const results = {};
  state.selectedIds.forEach((id) => {
    const inst = INSTRUMENTS[id];
    const ans = (state.answers[id] || []).map((v) => (v === null ? 0 : v));
    if (inst && typeof inst.score === "function") {
      results[id] = inst.score(ans);
    }
  });
  return results;
}

function generateInterventions(scores) {
  const alerts = [];
  const recs = [];

  // 1. Cek Red Flag PHQ-9 Item 9 (Ideasi menyakiti diri / bunuh diri)
  if (scores["PHQ-9"] && scores["PHQ-9"].item9 >= 1) {
    alerts.push({
      type: "critical",
      title: "PERINGATAN RISIKO KRITIS (PHQ-9 Item 9 ≥ 1)",
      detail:
        "Klien melaporkan adanya pikiran untuk mati atau menyakiti diri sendiri. Prioritaskan asesmen risiko bunuh diri mendalam, penyusunan Safety Plan (misalnya Stanley-Brown), serta keterlibatan dukungan terdekat/rujukan darurat sesuai kebutuhan klinis."
    });
  }

  // 2. Cek Trauma & Stabilisasi vs Eksplorasi
  const highPcl = scores["PCL-5"] && scores["PCL-5"].total >= 33;
  const modPcl = scores["PCL-5"] && scores["PCL-5"].total >= 20;
  const highAce = scores["ACEs"] && scores["ACEs"].total >= 4;
  const modAce = scores["ACEs"] && scores["ACEs"].total >= 1;

  const severeDistress =
    (scores["DASS-21"] && scores["DASS-21"].severity === "severe") ||
    (scores["PHQ-9"] && scores["PHQ-9"].severity === "severe") ||
    (scores["GAD-7"] && scores["GAD-7"].severity === "severe");

  const moderateDistress =
    (scores["DASS-21"] && scores["DASS-21"].severity === "moderate") ||
    (scores["PHQ-9"] && scores["PHQ-9"].severity === "moderate") ||
    (scores["GAD-7"] && scores["GAD-7"].severity === "moderate");

  if (highPcl || modPcl || highAce) {
    alerts.push({
      type: "warning",
      title: "INDIKASI TRAUMA / RIWAYAT PENGALAMAN BURUK MASA LALU",
      detail:
        "Terdeteksi indikasi gejala stres pasca-trauma atau paparan ACEs. Ikuti prinsip stabilisasi terlebih dahulu sebelum eksplorasi memori traumatis secara mendalam."
    });
  }

  // Fase 1: Stabilisasi & Regulasi Emosi
  if (highPcl || severeDistress || highAce) {
    recs.push({
      phase: "Prioritas 1 • Fase Stabilisasi & Regulasi Emosi",
      focus: "Membangun keamanan afektif, memperluas Window of Tolerance, dan menurunkan hiperarousal/distres akut sebelum intervensi eksploratif.",
      actions: [
        "Psikoedukasi respons stres/trauma secara normalisasi tanpa membebani klien.",
        "Latihan grounding sensorik (5-4-3-2-1), pernapasan diafragma/regulasi fisiologis, dan pemetaan pemicu (triggers).",
        "Menyusun rencana pengamanan (safety & coping plan) harian."
      ]
    });
  }

  // Fase 2: Intervensi Terarah Sesuai Profil Gejala
  if (highPcl) {
    recs.push({
      phase: "Prioritas 2 • Intervensi Berfokus Trauma (Setelah Stabil)",
      focus: "Pemrosesan memori dan keyakinan terkait trauma secara bertahap ketika regulasi emosi klien sudah cukup stabil.",
      actions: [
        "Pertimbangkan pendekatan Trauma-Focused CBT (seperti Cognitive Processing Therapy / Prolonged Exposure) atau teknik pemrosesan trauma sesuai kompetensi klinis.",
        "Evaluasi ulang skor PCL-5 dan tidur/hiperarousal secara berkala."
      ]
    });
  }

  if (
    (scores["PHQ-9"] && scores["PHQ-9"].total >= 10) ||
    (scores["GAD-7"] && scores["GAD-7"].total >= 10) ||
    moderateDistress
  ) {
    recs.push({
      phase: "Intervensi Gejala Afektif & Kecemasan",
      focus: "Menangani pola pikir distres, penghindaran, dan penurunan aktivitas bermakna.",
      actions: [
        "Terapkan Behavioral Activation (penjadwalan aktivitas bertahap & terukur) untuk gejala depresi/anhedonia.",
        "Terapkan Cognitive Restructuring / worry management (CBT) atau defusion/acceptance (ACT) untuk kecemasan dan ruminasi."
      ]
    });
  }

  if (highAce || modAce) {
    recs.push({
      phase: "Eksplorasi Pola Kelekatan & Skema Relasional",
      focus: "Memahami bagaimana pengalaman masa kecil memengaruhi regulasi emosi, batas diri (boundaries), dan relasi saat ini.",
      actions: [
        "Gunakan pendekatan Schema-informed / Attachment-informed exploration secara bertahap dan kolaboratif.",
        "Perkuat sumber daya dukungan sosial yang aman dan sehat di masa kini."
      ]
    });
  }

  if (scores["WHO-5"] && scores["WHO-5"].total < 50 && recs.length === 0) {
    recs.push({
      phase: "Penguatan Kesejahteraan Psikologis (Well-being)",
      focus: "Kesejahteraan subjektif berada di bawah ambang optimal meski gejala klinis berat belum menonjol.",
      actions: [
        "Lakukan psikoedukasi kebersihan tidur, rutinitas harian, dan keseimbangan aktivitas-pemulihan.",
        "Gunakan self-monitoring harian dan evaluasi ulang pada sesi berikutnya."
      ]
    });
  }

  if (severeDistress || highPcl) {
    recs.push({
      phase: "Pertimbangan Kolaborasi / Rujukan Medis",
      focus: "Evaluasi kemungkinan kebutuhan dukungan farmakoterapi atau penanganan multidisiplin.",
      actions: [
        "Pertimbangkan rujukan atau konsultasi ke psikiater apabila gejala berat menetap, mengganggu fungsi dasar, atau disertai gangguan tidur/somatik berat."
      ]
    });
  }

  if (recs.length === 0) {
    recs.push({
      phase: "Pemeliharaan & Konseling Suportif",
      focus: "Profil skor berada pada rentang rendah/normal pada instrumen yang diisi.",
      actions: [
        "Fokus pada klarifikasi tujuan konseling, penguatan strategi koping adaptif, dan pencegahan stres."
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

  const codeText = state.clientCode.trim() || "Klien Tanpa Kode";
  const noteText = state.sessionNote.trim();
  el("report-client-title").textContent = codeText;
  el("report-meta").textContent = `Waktu: ${state.lastComputed.timestamp}${noteText ? ` • ${noteText}` : ""}`;

  // Alerts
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

  // Score cards
  const grid = el("score-cards-grid");
  grid.innerHTML = "";
  Object.entries(scores).forEach(([id, sc]) => {
    const inst = INSTRUMENTS[id];
    const card = document.createElement("div");
    card.className = "bg-white border border-cornflower-soft rounded-2xl p-4 shadow-sm space-y-2";
    card.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <span class="text-xs font-bold text-cornflower-deep">${id}</span>
          <h4 class="text-sm font-bold text-slate-900">${inst.title}</h4>
        </div>
        <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full border ${severityBadgeClass(sc.severity)}">
          ${sc.level}
        </span>
      </div>
      <p class="text-xs font-semibold text-slate-700 pt-1">Hasil: ${sc.display}</p>
      ${
        id === "PHQ-9"
          ? `<p class="text-[11px] ${sc.item9 >= 1 ? "text-red-700 font-bold" : "text-slate-500"}">Item 9 (Ideasi menyakiti diri): skor ${sc.item9}</p>`
          : ""
      }
    `;
    grid.appendChild(card);
  });

  // Recommendations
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

function buildSummaryText() {
  if (!state.lastComputed) return "";
  const { scores, alerts, recs, timestamp } = state.lastComputed;
  const codeText = state.clientCode.trim() || "Klien";
  let txt = `RINGKASAN ASESMEN KLINIS\n`;
  txt += `Klien: ${codeText}\n`;
  txt += `Waktu: ${timestamp}\n\n`;

  if (alerts.length) {
    txt += `PERINGATAN KLINIS:\n`;
    alerts.forEach((a) => {
      txt += `- [${a.title}] ${a.detail}\n`;
    });
    txt += `\n`;
  }

  txt += `SKOR INSTRUMEN:\n`;
  Object.entries(scores).forEach(([id, sc]) => {
    txt += `- ${id}: ${sc.display} -> ${sc.level}\n`;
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
el("btn-preset-basic").addEventListener("click", () => {
  state.selectedIds = ["WHO-5", "PHQ-9", "GAD-7", "DASS-21"];
  renderInstrumentSelector();
});

el("btn-preset-all").addEventListener("click", () => {
  state.selectedIds = Object.keys(INSTRUMENTS);
  renderInstrumentSelector();
});

el("btn-start-consent").addEventListener("click", () => {
  if (!state.selectedIds.length) {
    el("setup-error").textContent = "Pilih minimal satu instrumen asesmen sebelum memulai.";
    el("setup-error").classList.remove("hidden");
    return;
  }
  el("setup-error").classList.add("hidden");
  state.clientCode = el("client-code").value;
  state.sessionNote = el("session-note").value;
  el("consent-checkbox").checked = false;
  el("consent-error").classList.add("hidden");
  showView("consent");
});

el("btn-back-setup").addEventListener("click", () => showView("setup"));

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
    showView("done");
  }
});

el("btn-done-to-clinician").addEventListener("click", openClinicianDashboard);
el("btn-open-clinician").addEventListener("click", openClinicianDashboard);

el("btn-cancel-pin").addEventListener("click", () => {
  showView("setup");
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

el("btn-copy-summary").addEventListener("click", async () => {
  const summary = buildSummaryText();
  try {
    await navigator.clipboard.writeText(summary);
    el("btn-copy-summary").textContent = "Tersalin ✓";
    setTimeout(() => {
      el("btn-copy-summary").textContent = "Salin Ringkasan";
    }, 2000);
  } catch {
    alert("Gagal menyalin otomatis. Silakan salin manual dari ringkasan.");
  }
});

el("btn-share-wa").addEventListener("click", () => {
  const summary = buildSummaryText();
  const url = `https://wa.me/?text=${encodeURIComponent(summary)}`;
  window.open(url, "_blank", "noopener,noreferrer");
});

el("btn-new-session").addEventListener("click", () => {
  el("client-code").value = "";
  el("session-note").value = "";
  renderInstrumentSelector();
  showView("setup");
});

// Init
renderInstrumentSelector();
showView("setup");
