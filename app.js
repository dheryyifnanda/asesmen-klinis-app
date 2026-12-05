// app.js - Alur Klien, Skoring Otomatis, Rekomendasi Intervensi & Cetak PDF Klinis Resmi
const CLINICIAN_PIN = "1234";

const state = {
  meta: {
    clientCode: "",
    date: "",
    ageGender: "",
    session: "",
    eduJob: "",
    examiner: ""
  },
  selectedIds: ["DASS-21", "ACES", "PCL-5", "POLA-ASUH", "BULLYING"],
  queue: [],
  currentIndex: 0,
  answers: {},
  bullyingContextAnswers: ["", "", "", ""],
  clinicianUnlocked: false,
  lastComputed: null
};

const el = (id) => document.getElementById(id);

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showView(viewName) {
  ["setup", "consent", "quiz", "done", "clinician"].forEach((v) => {
    el(`view-${v}`).classList.toggle("hidden", v !== viewName);
  });

  const subtitles = {
    setup: "Lembar Asesmen Praktik Profesi Psikologi • Mode Persiapan",
    consent: "Mode Klien • Informasi & Persetujuan",
    quiz: "Mode Klien • Pengisian Kuesioner",
    done: "Mode Klien • Selesai",
    clinician: "Dokumen Internal Pemeriksa • Skoring & Cetak PDF"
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

    const stepCount = inst.type === "bullying" ? `${inst.items.length} + 4 esai` : `${inst.items.length} item`;

    card.innerHTML = `
      <input
        type="checkbox"
        data-inst-id="${inst.id}"
        ${checked ? "checked" : ""}
        class="mt-1 w-4 h-4 accent-[#6495ED] rounded cursor-pointer"
      />
      <div class="flex-1">
        <div class="flex items-center justify-between gap-2">
          <span class="text-sm font-bold text-slate-900">${inst.shortName || inst.id}</span>
          <span class="text-[11px] font-medium px-2 py-0.5 rounded-full bg-white border border-cornflower-soft text-cornflower-deep">
            ${stepCount}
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
    const inst = INSTRUMENTS[id];
    if (!inst) return sum;
    return sum + inst.items.length + (inst.type === "bullying" ? 1 : 0);
  }, 0);
  el("selected-item-count").textContent = total;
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
        "Klien melaporkan adanya pikiran untuk mati atau menyakiti diri sendiri. Prioritaskan asesmen risiko bunuh diri mendalam, penyusunan Safety Plan (Stanley-Brown), dan keterlibatan dukungan terdekat/rujukan darurat."
    });
  }

  const highPcl = scores["PCL-5"] && scores["PCL-5"].total >= 31;
  const modPcl = scores["PCL-5"] && scores["PCL-5"].total >= 20;
  const highAce = scores["ACES"] && scores["ACES"].total >= 4;
  const modAce = scores["ACES"] && scores["ACES"].total >= 1;
  const highBully = scores["BULLYING"] && scores["BULLYING"].total >= 8;
  const highParentNeg = scores["POLA-ASUH"] && scores["POLA-ASUH"].severity === "severe";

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
      title: "INDIKASI TRAUMA / PAPARAN PENGALAMAN BURUK MASA LALU",
      detail:
        "Terdeteksi gejala stres pasca-trauma atau paparan ACEs signifikan. Terapkan prinsip stabilisasi dan regulasi emosi terlebih dahulu sebelum eksplorasi memori traumatis secara mendalam."
    });
  }

  if (highPcl || severeDistress || highAce) {
    recs.push({
      phase: "Prioritas 1 • Fase Stabilisasi & Regulasi Emosi",
      focus: "Membangun rasa aman emosional, memperluas Window of Tolerance, dan menurunkan hiperarousal akut sebelum intervensi eksploratif.",
      actions: [
        "Psikoedukasi respons stres/trauma secara normalisasi tanpa membebani klien.",
        "Latihan grounding sensorik (5-4-3-2-1), pernapasan diafragma, dan pemetaan pemicu (triggers).",
        "Menyusun rencana koping dan pengamanan harian bersama klien."
      ]
    });
  }

  if (highPcl) {
    recs.push({
      phase: "Prioritas 2 • Intervensi Berfokus Trauma (Setelah Stabil)",
      focus: "Pemrosesan memori dan keyakinan negatif terkait trauma secara bertahap setelah regulasi emosi klien memadai.",
      actions: [
        "Pertimbangkan Trauma-Focused CBT (Cognitive Processing Therapy / Prolonged Exposure) sesuai kompetensi klinis.",
        "Pantau perkembangan klaster intrusi, penghindaran, kognisi/mood, dan hiperarousal."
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
      focus: "Mengurangi ruminasi, penghindaran perilaku, dan peningkatan kapasitas fungsi harian.",
      actions: [
        "Behavioral Activation untuk gejala depresi/penurunan minat (DASS-D / PHQ-9).",
        "Cognitive Restructuring (CBT) atau teknik Acceptance & Defusion (ACT) untuk kecemasan dan stres."
      ]
    });
  }

  if (highAce || modAce || highParentNeg || highBully) {
    recs.push({
      phase: "Eksplorasi Pola Kelekatan, Skema Diri & Luka Relasional",
      focus: "Mengolah dampak pengalaman pengasuhan masa kecil dan/atau viktimisasi perundungan terhadap harga diri dan batas relasional saat ini.",
      actions: [
        "Eksplorasi skema maladaptif dini (kritik diri berlebihan, rasa tidak berharga, ketakutan ditolak) secara bertahap.",
        "Latihan asertivitas, self-compassion, dan penguatan relasi suportif yang aman."
      ]
    });
  }

  if (scores["WHO-5"] && scores["WHO-5"].total < 50 && recs.length === 0) {
    recs.push({
      phase: "Penguatan Kesejahteraan Psikologis (Well-being)",
      focus: "Kesejahteraan subjektif di bawah ambang optimal (<50%) tanpa distres berat.",
      actions: [
        "Psikoedukasi ritme tidur, aktivitas restoratif, dan pemantauan suasana hati harian."
      ]
    });
  }

  if (severeDistress || highPcl) {
    recs.push({
      phase: "Pertimbangan Kolaborasi / Rujukan Medis",
      focus: "Evaluasi kebutuhan dukungan multidisiplin apabila gejala berat mengganggu fungsi dasar.",
      actions: [
        "Pertimbangkan konsultasi/rujukan ke psikiater untuk evaluasi farmakoterapi pendamping."
      ]
    });
  }

  if (recs.length === 0) {
    recs.push({
      phase: "Pemeliharaan & Konseling Suportif",
      focus: "Skor instrumen berada dalam rentang normal/rendah.",
      actions: [
        "Fokus pada klarifikasi tujuan konseling, penguatan resiliensi, dan strategi pencegahan stres."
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

  const codeText = state.meta.clientCode.trim() || "Klien Tanpa Kode";
  el("report-client-title").textContent = codeText;
  el("report-meta").textContent = [
    state.meta.date ? `Tanggal: ${state.meta.date}` : `Waktu: ${state.lastComputed.timestamp}`,
    state.meta.ageGender ? `Usia/JK: ${state.meta.ageGender}` : "",
    state.meta.session ? `Sesi: ${state.meta.session}` : "",
    state.meta.examiner ? `Pemeriksa: ${state.meta.examiner}` : ""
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

// =========================================================================
// GENERATOR DOKUMEN CETAK PDF RESMI (Sesuai Format Lembar Praktik Psikologi)
// =========================================================================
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

  // Render Lembar Jawaban Klien untuk setiap instrumen yang diisi
  state.selectedIds.forEach((id, secIdx) => {
    const inst = INSTRUMENTS[id];
    const ansList = state.answers[id] || [];
    if (!inst) return;

    if (inst.type === "dual-parent") {
      sectionsHtml += `
        <div class="print-avoid-break" style="margin-top:14px;">
          <h3 style="font-size:11pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <p style="font-size:8.5pt; color:#475569; margin-bottom:4px;">
            0 = Tidak Pernah | 1 = Jarang | 2 = Sering | 3 = Selalu (Lingkaran biru menandai pilihan klien)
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
        <div class="print-avoid-break" style="margin-top:14px;">
          <h3 style="font-size:11pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <p style="font-size:8.5pt; color:#475569; margin-bottom:4px;">
            Pengalaman sebelum berusia 18 tahun: Ya (1) atau Tidak (0)
          </p>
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
        <div style="margin-top:14px;">
          <h3 style="font-size:11pt; font-weight:700; color:#1E3A8A; margin-bottom:2px;">
            Bagian ${secIdx + 1}: ${escapeHtml(inst.title)}
          </h3>
          <p style="font-size:8.5pt; color:#475569; margin-bottom:4px;">${escapeHtml(scaleLegend)}</p>
          <table class="clinical-table">
            <thead>
              <tr>
                <th style="width:28px; text-align:center;">No</th>
                <th>Pernyataan</th>
                ${scaleVals.map((v) => `<th style="width:34px; text-align:center;">${v}</th>`).join("")}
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
                  <div style="font-weight:700; font-size:9pt; margin-bottom:4px;">Pertanyaan Kontekstual Pengalaman Perundungan:</div>
                  ${inst.contextualQuestions
                    .map(
                      (cq, idx) => `
                      <div style="font-size:8.5pt; margin-bottom:4px;">
                        <div><strong>${escapeHtml(cq)}</strong></div>
                        <div style="color:#1E293B; padding-left:10px;">Jawaban: ${escapeHtml(state.bullyingContextAnswers[idx] || "-")}</div>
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

  // Halaman Dokumen Internal Pemeriksa (Rekapitulasi Skor & Intervensi)
  let scoringTablesHtml = "";

  if (scores["DASS-21"]) {
    const d = scores["DASS-21"];
    scoringTablesHtml += `
      <h4 style="font-size:10pt; font-weight:700; color:#1E3A8A; margin-top:10px;">
        Rekapitulasi Skor DASS-21 (Jumlahkan Butir Subskala &times; 2)
      </h4>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Subskala</th>
            <th>Nomor Butir</th>
            <th style="text-align:center;">Skor Mentah</th>
            <th style="text-align:center;">Skor Akhir (&times;2)</th>
            <th>Kategori Klien &amp; Norma Klasifikasi</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><strong>Depresi (D)</strong></td>
            <td>3, 5, 10, 13, 16, 17, 21</td>
            <td style="text-align:center;">${d.rawDep}</td>
            <td style="text-align:center;"><strong>${d.dep}</strong></td>
            <td><strong>${d.catDep}</strong> <span style="font-size:8pt; color:#475569;">(0-9 Normal | 10-13 Ringan | 14-20 Sedang | 21-27 Berat | &ge;28 Sangat Berat)</span></td>
          </tr>
          <tr>
            <td><strong>Kecemasan (A)</strong></td>
            <td>2, 4, 7, 9, 15, 19, 20</td>
            <td style="text-align:center;">${d.rawAnx}</td>
            <td style="text-align:center;"><strong>${d.anx}</strong></td>
            <td><strong>${d.catAnx}</strong> <span style="font-size:8pt; color:#475569;">(0-7 Normal | 8-9 Ringan | 10-14 Sedang | 15-19 Berat | &ge;20 Sangat Berat)</span></td>
          </tr>
          <tr>
            <td><strong>Stres (S)</strong></td>
            <td>1, 6, 8, 11, 12, 14, 18</td>
            <td style="text-align:center;">${d.rawStr}</td>
            <td style="text-align:center;"><strong>${d.str}</strong></td>
            <td><strong>${d.catStr}</strong> <span style="font-size:8pt; color:#475569;">(0-14 Normal | 15-18 Ringan | 19-25 Sedang | 26-33 Berat | &ge;34 Sangat Berat)</span></td>
          </tr>
        </tbody>
      </table>
    `;
  }

  if (scores["ACES"] || scores["PCL-5"]) {
    const a = scores["ACES"];
    const p = scores["PCL-5"];
    scoringTablesHtml += `
      <h4 style="font-size:10pt; font-weight:700; color:#1E3A8A; margin-top:10px;">
        Rekapitulasi Skor ACEs &amp; PCL-5
      </h4>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Instrumen / Klaster</th>
            <th>Butir / Aturan</th>
            <th style="text-align:center;">Skor Klien</th>
            <th>Acuan Interpretasi &amp; Status Kriteria</th>
          </tr>
        </thead>
        <tbody>
          ${
            a
              ? `<tr>
                  <td><strong>ACES Total</strong></td>
                  <td>Jumlah jawaban "Ya" (1–10)</td>
                  <td style="text-align:center;"><strong>${a.total} / 10</strong></td>
                  <td><strong>${a.level}</strong> (0: Tidak terpapar | 1–3: Risiko sedang | &ge;4: Paparan kumulatif tinggi)</td>
                </tr>`
              : ""
          }
          ${
            p
              ? `
                <tr>
                  <td><strong>PCL-5 Total</strong></td>
                  <td>Jumlah seluruh butir (1–20)</td>
                  <td style="text-align:center;"><strong>${p.total} / 80</strong></td>
                  <td><strong>${p.level}</strong> (Cut-off klinis indikasi PTSD: 31–33)</td>
                </tr>
                <tr>
                  <td>PCL-5 Kriteria B (Intrusi)</td>
                  <td>Butir 1–5 (min. 1 butir &ge;2)</td>
                  <td style="text-align:center;">${p.clusterB} / 20</td>
                  <td>Jumlah butir &ge;2: <strong>${p.bMetCount} butir</strong> (Terpenuhi: <strong>${p.bMet ? "Ya" : "Tidak"}</strong>)</td>
                </tr>
                <tr>
                  <td>PCL-5 Kriteria C (Penghindaran)</td>
                  <td>Butir 6–7 (min. 1 butir &ge;2)</td>
                  <td style="text-align:center;">${p.clusterC} / 8</td>
                  <td>Jumlah butir &ge;2: <strong>${p.cMetCount} butir</strong> (Terpenuhi: <strong>${p.cMet ? "Ya" : "Tidak"}</strong>)</td>
                </tr>
                <tr>
                  <td>PCL-5 Kriteria D (Kognisi &amp; Mood)</td>
                  <td>Butir 8–14 (min. 2 butir &ge;2)</td>
                  <td style="text-align:center;">${p.clusterD} / 28</td>
                  <td>Jumlah butir &ge;2: <strong>${p.dMetCount} butir</strong> (Terpenuhi: <strong>${p.dMet ? "Ya" : "Tidak"}</strong>)</td>
                </tr>
                <tr>
                  <td>PCL-5 Kriteria E (Arousal)</td>
                  <td>Butir 15–20 (min. 2 butir &ge;2)</td>
                  <td style="text-align:center;">${p.clusterE} / 24</td>
                  <td>Jumlah butir &ge;2: <strong>${p.eMetCount} butir</strong> (Terpenuhi: <strong>${p.eMet ? "Ya" : "Tidak"}</strong>)</td>
                </tr>
              `
              : ""
          }
        </tbody>
      </table>
    `;
  }

  if (scores["POLA-ASUH"] || scores["BULLYING"]) {
    const pa = scores["POLA-ASUH"];
    const bu = scores["BULLYING"];
    scoringTablesHtml += `
      <h4 style="font-size:10pt; font-weight:700; color:#1E3A8A; margin-top:10px;">
        Rekapitulasi Pola Asuh Orang Tua &amp; Riwayat Bullying
      </h4>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Dimensi / Aspek</th>
            <th>Nomor Butir</th>
            <th style="text-align:center;">Skor Ibu</th>
            <th style="text-align:center;">Skor Ayah</th>
            <th style="text-align:center;">Rentang Skor</th>
          </tr>
        </thead>
        <tbody>
          ${
            pa
              ? `
                <tr>
                  <td><strong>Pola Asuh: Kehangatan</strong></td>
                  <td>Butir 1, 2, 3, 4</td>
                  <td style="text-align:center;"><strong>${pa.warmthIbu}</strong></td>
                  <td style="text-align:center;"><strong>${pa.warmthAyah}</strong></td>
                  <td style="text-align:center;">0–12</td>
                </tr>
                <tr>
                  <td><strong>Pola Asuh: Penolakan / Kritik</strong></td>
                  <td>Butir 5, 6, 7</td>
                  <td style="text-align:center;"><strong>${pa.rejectIbu}</strong></td>
                  <td style="text-align:center;"><strong>${pa.rejectAyah}</strong></td>
                  <td style="text-align:center;">0–9</td>
                </tr>
                <tr>
                  <td><strong>Pola Asuh: Kontrol Berlebih</strong></td>
                  <td>Butir 8, 9, 10</td>
                  <td style="text-align:center;"><strong>${pa.controlIbu}</strong></td>
                  <td style="text-align:center;"><strong>${pa.controlAyah}</strong></td>
                  <td style="text-align:center;">0–9</td>
                </tr>
              `
              : ""
          }
          ${
            bu
              ? `
                <tr>
                  <td><strong>Skor Total Viktimisasi Bullying</strong></td>
                  <td>Bagian Bullying (Butir 1–5)</td>
                  <td colspan="2" style="text-align:center;"><strong>Skor Total: ${bu.total} (${bu.level})</strong></td>
                  <td style="text-align:center;">0–15</td>
                </tr>
              `
              : ""
          }
        </tbody>
      </table>
    `;
  }

  // Instrumen Tambahan (WHO-5, PHQ-9, GAD-7) jika ikut dipilih
  const extraIds = ["WHO-5", "PHQ-9", "GAD-7"].filter((id) => scores[id]);
  if (extraIds.length > 0) {
    scoringTablesHtml += `
      <h4 style="font-size:10pt; font-weight:700; color:#1E3A8A; margin-top:10px;">
        Rekapitulasi Skrining Tambahan (WHO-5 / PHQ-9 / GAD-7)
      </h4>
      <table class="clinical-table">
        <thead>
          <tr>
            <th>Instrumen</th>
            <th>Skor Klien</th>
            <th>Interpretasi Klinis</th>
          </tr>
        </thead>
        <tbody>
          ${extraIds
            .map((id) => {
              const s = scores[id];
              const extraNote = id === "PHQ-9" ? ` (Item 9 Ideasi Menyakiti Diri: ${s.item9})` : "";
              return `
                <tr>
                  <td><strong>${id}</strong></td>
                  <td><strong>${s.display}</strong></td>
                  <td>${s.level}${extraNote}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;
  }

  const printHtml = `
    <div>
      <!-- HEADER LEMBAR ASESMEN KLIEN -->
      <div style="display:flex; justify-content:space-between; align-items:flex-start; border-bottom:2px solid #6495ED; padding-bottom:6px; margin-bottom:10px;">
        <div>
          <div style="font-size:12pt; font-weight:800; color:#1E3A8A;">LEMBAR ASESMEN PRAKTIK PROFESI PSIKOLOGI</div>
          <div style="font-size:10pt; font-weight:700; color:#0F172A;">Paket Kuesioner Pengalaman Hidup &amp; Kondisi Emosional</div>
          <div style="font-size:8.5pt; color:#475569;">Instrumen Pemetaan Kondisi Terkini, Riwayat Perkembangan, Pola Asuh, dan Pengalaman Menekan</div>
        </div>
        <div style="border:1.5px solid #DC2626; color:#DC2626; font-weight:800; font-size:8.5pt; padding:3px 8px; border-radius:4px;">
          RAHASIA
        </div>
      </div>

      <!-- TABEL IDENTITAS KLIEN -->
      <table class="clinical-table">
        <tbody>
          <tr>
            <td style="width:22%; background:#EEF4FF;"><strong>Inisial / Kode Klien</strong></td>
            <td style="width:28%;">${escapeHtml(m.clientCode || "-")}</td>
            <td style="width:22%; background:#EEF4FF;"><strong>Tanggal Pengisian</strong></td>
            <td style="width:28%;">${escapeHtml(m.date || "-")}</td>
          </tr>
          <tr>
            <td style="background:#EEF4FF;"><strong>Usia / Jenis Kelamin</strong></td>
            <td>${escapeHtml(m.ageGender || "-")}</td>
            <td style="background:#EEF4FF;"><strong>Sesi Ke-</strong></td>
            <td>${escapeHtml(m.session || "-")}</td>
          </tr>
          <tr>
            <td style="background:#EEF4FF;"><strong>Pendidikan / Pekerjaan</strong></td>
            <td>${escapeHtml(m.eduJob || "-")}</td>
            <td style="background:#EEF4FF;"><strong>Nama Pemeriksa</strong></td>
            <td>${escapeHtml(m.examiner || "-")}</td>
          </tr>
        </tbody>
      </table>

      <p style="font-size:8.5pt; color:#334155; background:#F8FAFC; border:1px solid #CBD5E1; padding:6px 8px; border-radius:4px;">
        <strong>Informasi &amp; Persetujuan Pengisian:</strong> Seluruh informasi yang Anda isikan dalam lembar ini bersifat rahasia dan hanya digunakan untuk kepentingan asesmen serta layanan psikologis profesional. Tidak ada jawaban yang benar atau salah.
      </p>

      ${sectionsHtml}

      <!-- HALAMAN BARU: DOKUMEN INTERNAL PEMERIKSA -->
      <div class="print-page-break">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #6495ED; padding-bottom:6px; margin-bottom:10px;">
          <div>
            <div style="font-size:11.5pt; font-weight:800; color:#1E3A8A;">DOKUMEN INTERNAL PEMERIKSA — LEMBAR SKORING &amp; REKAPITULASI KLINIS</div>
            <div style="font-size:8.5pt; color:#475569;">Diisi / Dicetak oleh Pemeriksa / Konselor (Tidak Diberikan kepada Klien)</div>
          </div>
          <div style="border:1.5px solid #DC2626; color:#DC2626; font-weight:800; font-size:8.5pt; padding:3px 8px; border-radius:4px;">
            RAHASIA
          </div>
        </div>

        <table class="clinical-table">
          <tbody>
            <tr>
              <td style="width:22%; background:#EEF4FF;"><strong>Inisial / Kode Klien</strong></td>
              <td style="width:28%;">${escapeHtml(m.clientCode || "-")}</td>
              <td style="width:22%; background:#EEF4FF;"><strong>Tanggal Skoring</strong></td>
              <td style="width:28%;">${escapeHtml(m.date || new Date().toLocaleDateString("id-ID"))}</td>
            </tr>
            <tr>
              <td style="background:#EEF4FF;"><strong>Usia / Jenis Kelamin</strong></td>
              <td>${escapeHtml(m.ageGender || "-")}</td>
              <td style="background:#EEF4FF;"><strong>Nama Pemeriksa</strong></td>
              <td>${escapeHtml(m.examiner || "-")}</td>
            </tr>
          </tbody>
        </table>

        ${
          alerts.length
            ? `
              <div style="border:1.5px solid #DC2626; background:#FEF2F2; padding:8px 10px; border-radius:4px; margin-bottom:10px;">
                <div style="font-weight:800; color:#991B1B; font-size:9.5pt;">PERINGATAN KLINIS PRIORITAS:</div>
                ${alerts
                  .map(
                    (al) => `<div style="font-size:8.5pt; color:#7F1D1D; margin-top:3px;"><strong>• ${escapeHtml(al.title)}:</strong> ${escapeHtml(al.detail)}</div>`
                  )
                  .join("")}
              </div>
            `
            : ""
        }

        ${scoringTablesHtml}

        <!-- REKOMENDASI INTERVENSI OTOMATIS -->
        <div class="print-avoid-break" style="margin-top:12px; border:1px solid #6495ED; border-radius:6px; padding:8px 10px; background:#F8FAFC;">
          <div style="font-weight:800; font-size:9.5pt; color:#1E3A8A; margin-bottom:4px;">
            Rekomendasi Arah Intervensi Klinis (Otomatis Berbasis Profil Skor)
          </div>
          ${recs
            .map(
              (r) => `
                <div style="margin-bottom:6px; font-size:8.5pt;">
                  <div style="font-weight:700; color:#0F172A;">${escapeHtml(r.phase)}</div>
                  <div style="color:#334155;">${escapeHtml(r.focus)}</div>
                  <ul style="margin:2px 0 0 16px; color:#1E293B;">
                    ${r.actions.map((act) => `<li>${escapeHtml(act)}</li>`).join("")}
                  </ul>
                </div>
              `
            )
            .join("")}
        </div>

        <!-- CATATAN OBSERVASI KLINIS PEMERIKSA -->
        <div class="print-avoid-break" style="margin-top:12px; border:1px solid #64748B; border-radius:6px; padding:8px 10px; min-height:85px;">
          <div style="font-weight:700; font-size:9pt; color:#1E3A8A; margin-bottom:4px;">
            Catatan Observasi Klinis &amp; Prioritas Tindak Lanjut Pemeriksa
          </div>
          <div style="font-size:9pt; white-space:pre-wrap; color:#0F172A;">${escapeHtml(obsNotes || " ")}</div>
        </div>
      </div>
    </div>
  `;

  el("print-report-container").innerHTML = printHtml;
}

function buildSummaryText() {
  if (!state.lastComputed) return "";
  const { scores, alerts, recs, timestamp } = state.lastComputed;
  const codeText = state.meta.clientCode.trim() || "Klien";
  let txt = `RINGKASAN ASESMEN KLINIS\nKlien: ${codeText}\nWaktu: ${timestamp}\n\n`;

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
el("btn-preset-pdf").addEventListener("click", () => {
  state.selectedIds = ["DASS-21", "ACES", "PCL-5", "POLA-ASUH", "BULLYING"];
  renderInstrumentSelector();
});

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
  state.meta = {
    clientCode: el("client-code").value,
    date: el("client-date").value,
    ageGender: el("client-age-gender").value,
    session: el("client-session").value,
    eduJob: el("client-edu-job").value,
    examiner: el("examiner-name").value
  };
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

el("btn-cancel-pin").addEventListener("click", () => showView("setup"));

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
    alert("Gagal menyalin otomatis. Silakan salin manual.");
  }
});

el("btn-share-wa").addEventListener("click", () => {
  const summary = buildSummaryText();
  window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, "_blank", "noopener,noreferrer");
});

el("btn-new-session").addEventListener("click", () => {
  el("client-code").value = "";
  el("client-age-gender").value = "";
  el("client-session").value = "";
  el("client-edu-job").value = "";
  el("clinician-observation-notes").value = "";
  renderInstrumentSelector();
  showView("setup");
});

// Set tanggal hari ini secara default
el("client-date").valueAsDate = new Date();
renderInstrumentSelector();
showView("setup");
