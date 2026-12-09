(function () {
  "use strict";

  // Independent dashboard recovery. This runs after dashboard-ui.js and restores
  // the five workspaces if the primary layout script did not finish mounting.
  const byId = (id) => document.getElementById(id);
  let recoveryMounted = false;

  function isAuthenticatedDashboard() {
    const view = byId("view-clinician");
    const auth = byId("clinician-auth-box");
    const panel = byId("clinician-report-panel");
    return Boolean(view && auth && panel &&
      !view.classList.contains("hidden") &&
      auth.classList.contains("hidden") &&
      !panel.classList.contains("hidden"));
  }

  function makeStyles() {
    if (byId("dashboard-recovery-style")) return;
    const style = document.createElement("style");
    style.id = "dashboard-recovery-style";
    style.textContent = `
      #counselor-bottom-nav.dashboard-section-nav {
        display:grid !important; position:fixed !important; left:50% !important; right:auto !important;
        top:auto !important; bottom:calc(8px + env(safe-area-inset-bottom)) !important;
        transform:translateX(-50%) !important; z-index:2147482000 !important;
        grid-template-columns:repeat(5,minmax(0,1fr)) !important; align-items:center !important;
        gap:3px !important; width:min(480px,calc(100vw - 24px)) !important;
        min-height:60px !important; margin:0 !important; padding:5px !important;
        border:1px solid rgba(139,116,220,.28) !important; border-radius:18px !important;
        background:rgba(255,255,255,.94) !important; box-shadow:0 10px 28px rgba(30,41,59,.18) !important;
        -webkit-backdrop-filter:blur(16px) saturate(145%) !important; backdrop-filter:blur(16px) saturate(145%) !important;
      }
      #counselor-bottom-nav.dashboard-section-nav button {
        display:flex !important; flex-direction:column !important; align-items:center !important;
        justify-content:center !important; gap:3px !important; min-width:0 !important;
        min-height:48px !important; padding:3px 1px !important; border:1px solid transparent !important;
        border-radius:12px !important; background:transparent !important; color:#334155 !important;
        font-size:9px !important; font-weight:750 !important; line-height:1.1 !important;
        white-space:normal !important; text-align:center !important; overflow-wrap:anywhere !important;
      }
      #counselor-bottom-nav.dashboard-section-nav button[aria-selected="true"] {
        color:#fff !important; background:linear-gradient(135deg,#6495ed,#8b5cf6,#8f14b8) !important;
        box-shadow:0 4px 12px rgba(100,80,190,.24) !important;
      }
      #counselor-bottom-nav.dashboard-section-nav button .dashboard-recovery-icon {
        display:block !important; font-size:17px !important; line-height:1 !important;
      }
      #dashboard-recovery-content { display:flex; flex-direction:column; gap:1rem; min-width:0; }
      #dashboard-recovery-content .dashboard-section-panel { display:none !important; min-width:0; padding-bottom:calc(6rem + env(safe-area-inset-bottom)); }
      #dashboard-recovery-content .dashboard-section-panel.is-active { display:block !important; }
      #dashboard-recovery-content .dashboard-section-panel > * + * { margin-top:1rem; }
      @media(max-width:520px) {
        #counselor-bottom-nav.dashboard-section-nav { width:calc(100vw - 16px) !important; bottom:calc(5px + env(safe-area-inset-bottom)) !important; }
        #counselor-bottom-nav.dashboard-section-nav button { font-size:8px !important; }
      }
    `;
    document.head.appendChild(style);
  }

  function ensureResultsSubmenus(host) {
    const documentation = byId("clinician-documentation") || host;
    let root = byId("assessment-results-content");
    if (!root) {
      root = document.createElement("div");
      root.id = "assessment-results-content";
      root.className = "space-y-4";
      documentation.prepend(root);
    }
    let nav = byId("assessment-results-subnav");
    let psychological = byId("assessment-results-psychological");
    let research = byId("assessment-results-research");
    if (!psychological) {
      psychological = document.createElement("section");
      psychological.id = "assessment-results-psychological";
      psychological.className = "assessment-results-subpanel";
      root.appendChild(psychological);
    }
    if (!research) {
      research = document.createElement("section");
      research.id = "assessment-results-research";
      research.className = "assessment-results-subpanel";
      root.appendChild(research);
    }
    // Reparent pre-existing nodes as well as newly created nodes into one
    // stable results root; recovery must not leave a submenu orphaned.
    if (psychological.parentElement !== root) root.appendChild(psychological);
    if (research.parentElement !== root) root.appendChild(research);
    if (nav && nav.parentElement !== root) root.prepend(nav);
    if (!nav) {
      nav = document.createElement("nav");
      nav.id = "assessment-results-subnav";
      nav.className = "grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4";
      nav.setAttribute("aria-label", "Submenu Hasil Asesmen");
      nav.innerHTML =
        '<button type="button" data-results-tab="psychological" aria-pressed="true">1. Hasil Alat Test Psikologi</button>' +
        '<button type="button" data-results-tab="research" aria-pressed="false">2. Hasil Asesmen Klinis &amp; Psikososial HIV</button>';
      root.prepend(nav);
    }
    const researchHost = byId("hiv-psychosocial-results");
    if (researchHost && researchHost.parentElement !== research) research.appendChild(researchHost);
    // Keep the archived results panel only when the current independent HIV
    // results host is unavailable; active K1/K2 results use the panel above.
    const archivedResearchHost = byId("clinician-lgbtq-results");
    if (!researchHost && archivedResearchHost && archivedResearchHost.parentElement !== research) {
      research.appendChild(archivedResearchHost);
    }
    const results = byId("clients-results-panel");
    if (results && results.parentElement !== psychological) psychological.appendChild(results);
    const clinicalResults = byId("clinical-assessment-results");
    if (clinicalResults && clinicalResults.parentElement !== psychological) {
      psychological.appendChild(clinicalResults);
    }
    const psychologicalTab = nav.querySelector('[data-results-tab="psychological"]');
    const researchTab = nav.querySelector('[data-results-tab="research"]');
    if (psychologicalTab) psychologicalTab.textContent = "1. Hasil Alat Test Psikologi";
    if (researchTab) researchTab.textContent = "2. Hasil Asesmen Klinis & Psikososial HIV";
    psychological.hidden = false;
    if (!nav.dataset.resultsBound) {
      nav.addEventListener("click", event => {
        const button = event.target.closest("[data-results-tab]");
        if (!button) return;
        const selected = button.dataset.resultsTab;
        psychological.hidden = selected !== "psychological";
        research.hidden = selected !== "research";
        psychological.classList.toggle("is-active", selected === "psychological");
        research.classList.toggle("is-active", selected === "research");
        nav.querySelectorAll("[data-results-tab]").forEach(tab => tab.setAttribute("aria-pressed", tab === button ? "true" : "false"));
        if (selected === "psychological" && typeof window.refreshSubmittedClients === "function") window.refreshSubmittedClients();
      });
      nav.dataset.resultsBound = "true";
    }
    const selectedButton = nav.querySelector('[aria-pressed="true"]') || nav.querySelector('[data-results-tab="psychological"]');
    const activeTab = selectedButton && selectedButton.dataset.resultsTab === "research"
      ? "research"
      : (research.classList.contains("is-active") && !psychological.classList.contains("is-active") ? "research" : "psychological");
    nav.querySelectorAll("[data-results-tab]").forEach(tab => {
      tab.setAttribute("aria-pressed", tab.dataset.resultsTab === activeTab ? "true" : "false");
    });
    psychological.classList.toggle("is-active", activeTab === "psychological");
    research.classList.toggle("is-active", activeTab === "research");
    psychological.hidden = activeTab !== "psychological";
    research.hidden = activeTab !== "research";
    if (!byId("assessment-results-recovery-style")) {
      const style = document.createElement("style");
      style.id = "assessment-results-recovery-style";
      style.textContent =
        "#assessment-results-subnav{display:grid;grid-template-columns:repeat(1,minmax(0,1fr));gap:.5rem;margin-bottom:1rem}" +
        "#assessment-results-subnav button{min-height:48px;padding:12px 14px;border:1px solid #dbe4ef;border-radius:14px;background:#fff;color:#334155;text-align:left;font-size:12px;font-weight:800;line-height:1.45}" +
        "#assessment-results-subnav button[aria-pressed=true]{border-color:#8b5cf6;background:linear-gradient(135deg,#eef4ff,#f4eaff);color:#312e81}" +
        ".assessment-results-subpanel[hidden]{display:none!important}" +
        "@media(min-width:640px){#assessment-results-subnav{grid-template-columns:repeat(2,minmax(0,1fr))}}";
      document.head.appendChild(style);
    }
    return { root, nav, psychological, research };
  }

  function createResultsPanel(host) {
    const sections = ensureResultsSubmenus(host);
    let results = byId("clients-results-panel");
    if (!results) {
      results = document.createElement("section");
      results.id = "clients-results-panel";
      results.className = "glass-panel rounded-2xl p-4 space-y-3";
      results.innerHTML =
        '<div class="border-b border-slate-200 pb-3"><h3 class="text-base font-bold text-slate-900">Klien & Hasil Asesmen</h3><p class="mt-1 text-xs text-slate-600">Pilih klien untuk melihat hasil Kuesioner Sesi 1, 2, dan 3.</p></div>' +
        '<div class="flex items-center justify-between gap-2"><p id="clients-results-status" class="text-xs text-slate-500" role="status" aria-live="polite">Daftar klien belum dimuat.</p><button id="btn-refresh-client-results" type="button" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold">Muat ulang</button></div>' +
        '<div id="clients-results-list" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>' +
        '<div id="client-result-detail" class="hidden space-y-3 border-t border-slate-200 pt-4"></div>';
    }
    if (results.parentElement !== sections.psychological) sections.psychological.appendChild(results);
    results.classList.remove("hidden");
    return results;
  }

  async function renderFallbackClientResult(client, record) {
    const detail = byId("client-result-detail");
    if (!detail) return;
    detail.replaceChildren();
    detail.classList.remove("hidden");
    const title = document.createElement("h4");
    title.className = "font-bold text-sm text-slate-900";
    title.textContent = "Hasil Alat Test Psikologi — " + (client.clientName || "Klien");
    detail.appendChild(title);
    const idLine = document.createElement("p");
    idLine.className = "text-xs font-semibold text-slate-600";
    idLine.textContent = "ID Klien: " + String(client.clientId || "—");
    detail.appendChild(idLine);

    const submissions = record.submissions && typeof record.submissions === "object" ? record.submissions : {};
    const resultSessionKeys = ["sesi1", "sesi2", "sesi3"].filter(key => submissions[key] && submissions[key].answers);
    let clientSummary = {};
    const reportSnapshots = {};
    try {
      const response = await fetch("/api/client-psychological-summary?clientId=" + encodeURIComponent(client.clientId), {
        headers: { Authorization: "Bearer " + state.counselorToken, Accept: "application/json" }, cache: "no-store"
      });
      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.ok) clientSummary = payload.client_summary || {};
    } catch (error) { console.warn("Ringkasan psikologis tidak dapat dimuat pada mode pemulihan.", error); }
    await Promise.all(resultSessionKeys.map(async sessionKey => {
      try {
        const response = await fetch("/api/report?clientId=" + encodeURIComponent(client.clientId) + "&sessionKey=" + encodeURIComponent(sessionKey), {
          headers: { Authorization: "Bearer " + state.counselorToken, Accept: "application/json" }, cache: "no-store"
        });
        const payload = await response.json().catch(() => ({}));
        if (response.ok && payload.ok) reportSnapshots[sessionKey] = payload.record || {};
      } catch (error) { console.warn("Revisi hasil asesmen gagal dimuat untuk " + sessionKey, error); }
    }));

    const summaryForm = clientSummary.clinical_formulation_client_view || {};
    const summaryProgress = clientSummary.progress_tracking || {};
    const summaryPlan = clientSummary.action_plan || {};
    let renderedSessions = 0;
    for (const sessionKey of ["sesi1", "sesi2", "sesi3"]) {
      const submission = submissions[sessionKey];
      if (!submission || !submission.answers) continue;
      renderedSessions++;
      const section = document.createElement("section");
      section.className = "rounded-xl border border-slate-200 bg-white p-3 space-y-2";
      const heading = document.createElement("h5");
      heading.className = "font-bold text-sm text-slate-900";
      heading.textContent = "Kuesioner " + sessionKey.toUpperCase();
      section.appendChild(heading);
      const identity = document.createElement("div");
      identity.className = "rounded-lg bg-slate-50 p-3 text-xs text-slate-700 space-y-1";
      const identityTitle = document.createElement("p");
      identityTitle.className = "font-bold";
      identityTitle.textContent = "1. Identitas Klien";
      identity.appendChild(identityTitle);
      [ "Nama: " + (client.clientName || record.clientName || "Belum tercatat"),
        "ID Klien: " + String(client.clientId || "—"),
        "Waktu pengiriman: " + (submission.savedAt ? new Date(submission.savedAt).toLocaleString("id-ID") : "Tidak tersedia")
      ].forEach(value => { const line = document.createElement("p"); line.textContent = value; identity.appendChild(line); });
      section.appendChild(identity);

      const ids = typeof SESSION_CONFIG !== "undefined" && SESSION_CONFIG[sessionKey] ? SESSION_CONFIG[sessionKey].instruments : [];
      const instrumentBox = document.createElement("div");
      instrumentBox.className = "rounded-lg border border-slate-200 p-3 space-y-1";
      const instrumentTitle = document.createElement("p");
      instrumentTitle.className = "text-xs font-bold";
      instrumentTitle.textContent = "Instrumen yang tercatat";
      instrumentBox.appendChild(instrumentTitle);
      ids.forEach(id => {
        const inst = typeof INSTRUMENTS !== "undefined" ? INSTRUMENTS[id] : null;
        const row = document.createElement("p");
        row.className = "text-xs text-slate-700";
        row.textContent = (inst && (inst.title || id) || id) + " — " + (Array.isArray(submission.answers[id]) ? "Jawaban tersimpan" : "Belum ada jawaban");
        instrumentBox.appendChild(row);
      });
      section.appendChild(instrumentBox);

      const scores = {};
      ids.forEach(id => {
        const inst = typeof INSTRUMENTS !== "undefined" ? INSTRUMENTS[id] : null;
        const values = submission.answers[id];
        if (!inst || typeof inst.score !== "function" || !Array.isArray(values)) return;
        const complete = inst.type === "dual-parent"
          ? values.length === inst.items.length && values.every(v => v && typeof v.ibu === "number" && typeof v.ayah === "number")
          : values.length === inst.items.length && values.every(v => typeof v === "number" && Number.isFinite(v));
        if (!complete) return;
        try { scores[id] = inst.type === "bullying" ? inst.score(values, submission.bullyingContextAnswers || []) : inst.score(values); }
        catch (error) { console.warn("Skoring sesi " + sessionKey + " gagal:", error); }
      });

      const scoring = document.createElement("div");
      scoring.className = "rounded-lg border border-teal-100 bg-teal-50/60 p-3 space-y-2";
      const scoringTitle = document.createElement("p");
      scoringTitle.className = "text-xs font-bold text-teal-900";
      scoringTitle.textContent = "1. Ringkasan Hasil Skor & Hasil Instrumen";
      scoring.appendChild(scoringTitle);
      if (Object.keys(scores).length) {
        Object.entries(scores).forEach(([id, score]) => {
          const line = document.createElement("p");
          line.className = "text-xs text-slate-700";
          line.textContent = id + ": " + (score.display || "Skor tersedia") + " — " + (score.level || "Deskriptif");
          scoring.appendChild(line);
        });
      } else {
        const empty = document.createElement("p");
        empty.className = "text-xs text-amber-800";
        empty.textContent = "Belum ada instrumen lengkap yang dapat diskor pada sesi ini.";
        scoring.appendChild(empty);
      }
      const highlightList = Array.isArray(summaryForm.assessment_highlights) ? summaryForm.assessment_highlights : [];
      const sessionCodes = ids.map(id => String(id).toUpperCase());
      const highlights = highlightList.filter(item => {
        const code = String(item && item.instrument_code || "").toUpperCase();
        return !code || sessionCodes.includes(code) || sessionKey === resultSessionKeys[resultSessionKeys.length - 1];
      });
      if (highlights.length) {
        const sourceTitle = document.createElement("p");
        sourceTitle.className = "pt-2 border-t border-teal-100 text-xs font-bold text-teal-900";
        sourceTitle.textContent = "Makna hasil dari Menu Ringkasan";
        scoring.appendChild(sourceTitle);
        highlights.forEach(item => {
          const line = document.createElement("p");
          line.className = "text-xs leading-relaxed text-slate-700";
          line.textContent = [item.client_friendly_title, item.functional_meaning].filter(Boolean).join(": ");
          scoring.appendChild(line);
        });
      }
      section.appendChild(scoring);

      const reportRecord = reportSnapshots[sessionKey] || {};
      const reportSections = reportRecord.sections || reportRecord.draft && reportRecord.draft.sections || {};
      const requiredKeys = ["scoringResult", "recommendationDirection", "normAndCutoffInterpretation", "protocolValidityEvaluation", "crossValidationTriangulation", "caseConceptualization", "clinicalIssuesAndFollowUp"];
      const hasReportSections = requiredKeys.every(key => typeof reportSections[key] === "string");
      const practice = (Array.isArray(summaryPlan.home_practice) ? summaryPlan.home_practice : [])
        .map(item => typeof item === "string" ? item : [item && item.task, item && item.safety_note].filter(Boolean).join(" — ")).filter(Boolean);
      const recommendation = document.createElement("div");
      recommendation.className = "rounded-xl border border-violet-100 bg-violet-50/60 p-3 space-y-2";
      const recommendationTitle = document.createElement("p");
      recommendationTitle.className = "text-xs font-bold text-violet-900";
      recommendationTitle.textContent = "2. Rekomendasi Arah Intervensi Klinis";
      recommendation.appendChild(recommendationTitle);
      const planLines = [summaryPlan.next_session_focus ? "Fokus sesi berikutnya: " + summaryPlan.next_session_focus : "", practice.length ? "Latihan mandiri: " + practice.join("; ") : "", summaryPlan.referral_or_collaboration ? "Rujukan/kolaborasi: " + summaryPlan.referral_or_collaboration : ""].filter(Boolean);
      const planText = document.createElement("p");
      planText.className = "text-xs leading-relaxed text-slate-700";
      planText.textContent = planLines.length ? "Dari Menu Ringkasan — " + planLines.join(" • ") : "Belum ada rencana tindak lanjut pada Menu Ringkasan.";
      recommendation.appendChild(planText);
      if (typeof generateInterventions === "function") {
        (generateInterventions(scores).recs || []).forEach(rec => {
          const line = document.createElement("p");
          line.className = "text-xs leading-relaxed text-slate-700";
          line.textContent = [rec.phase, rec.focus, (rec.actions || []).join("; ")].filter(Boolean).join(" — ");
          recommendation.appendChild(line);
        });
      }
      const recommendationEditor = document.createElement("textarea");
      recommendationEditor.className = "w-full min-h-24 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700";
      recommendationEditor.maxLength = 12000;
      recommendationEditor.setAttribute("aria-label", "Edit rekomendasi arah intervensi klinis");
      const savedRecommendation = String(reportSections.recommendationDirection || "");
      recommendationEditor.value = savedRecommendation && !/^Belum tersedia dari aturan skoring deterministik/i.test(savedRecommendation) ? savedRecommendation : planLines.join("\n") || savedRecommendation;
      recommendationEditor.placeholder = "Tambahkan atau sesuaikan arah intervensi berdasarkan hasil asesmen dan pertimbangan klinis.";
      recommendation.appendChild(recommendationEditor);
      section.appendChild(recommendation);

      const interim = document.createElement("div");
      interim.className = "rounded-xl border border-blue-100 bg-blue-50/60 p-3 space-y-2";
      const interimTitle = document.createElement("p");
      interimTitle.className = "text-xs font-bold text-blue-900";
      interimTitle.textContent = "3. Hasil Akhir Sementara dan Observasi Lanjutan";
      interim.appendChild(interimTitle);
      const interimLines = [summaryForm.diagnostic_or_working_statement,
        summaryProgress.improvements && summaryProgress.improvements.length ? "Kemajuan yang teramati: " + summaryProgress.improvements.join("; ") : "",
        summaryProgress.focus_areas && summaryProgress.focus_areas.length ? "Area yang masih perlu diperhatikan: " + summaryProgress.focus_areas.join("; ") : "",
        summaryProgress.session_engagement_note].filter(Boolean);
      const interimSource = document.createElement("p");
      interimSource.className = "text-xs leading-relaxed text-slate-700 whitespace-pre-line";
      interimSource.textContent = interimLines.join("\n") || "Belum ada kesimpulan sementara atau catatan perkembangan dari Menu Ringkasan.";
      interim.appendChild(interimSource);
      const observationLabel = document.createElement("label");
      observationLabel.className = "block text-xs font-semibold text-slate-800";
      observationLabel.textContent = "Observasi lanjutan / catatan pemeriksa";
      const observationEditor = document.createElement("textarea");
      observationEditor.className = "mt-1 w-full min-h-32 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700";
      observationEditor.maxLength = 12000;
      observationEditor.setAttribute("aria-label", "Edit hasil akhir sementara dan observasi lanjutan");
      observationEditor.placeholder = "Tambahkan hasil observasi langsung, wawancara, perubahan fungsi, faktor kontekstual, respons intervensi, atau informasi lanjutan yang sudah diverifikasi.";
      observationEditor.value = String(reportSections.clinicalIssuesAndFollowUp || "");
      observationLabel.appendChild(observationEditor);
      interim.appendChild(observationLabel);

      const saveButton = document.createElement("button");
      saveButton.type = "button";
      saveButton.className = "rounded-lg bg-[#142B4A] px-4 py-2 text-xs font-bold text-white disabled:opacity-50";
      saveButton.textContent = "Simpan Rekomendasi & Observasi";
      saveButton.disabled = !hasReportSections || reportRecord.status === "final" || !window.ClinicalReportStatusManager;
      const saveStatus = document.createElement("p");
      saveStatus.className = "text-xs text-slate-600";
      saveStatus.setAttribute("role", "status");
      saveStatus.textContent = hasReportSections ? "Perubahan tersimpan dengan revisi laporan per sesi." : "Sumber laporan belum siap. Lengkapi dan simpan sesi asesmen terlebih dahulu.";
      saveButton.addEventListener("click", async () => {
        if (!window.ClinicalReportStatusManager || !hasReportSections) return;
        saveButton.disabled = true;
        saveStatus.textContent = "Menyimpan perubahan…";
        const nextSections = Object.assign({}, reportSections, {
          recommendationDirection: recommendationEditor.value,
          clinicalIssuesAndFollowUp: observationEditor.value
        });
        try {
          const saved = await window.ClinicalReportStatusManager.saveSections(client.clientId, sessionKey, state.counselorToken, nextSections, Number(reportRecord.editRevision) || 0);
          reportSnapshots[sessionKey] = Object.assign({}, reportRecord, { sections: saved.sections || nextSections, editRevision: Number(saved.editRevision) || 0 });
          saveStatus.textContent = "Rekomendasi dan observasi tersimpan. Revisi " + String(saved.editRevision || 0) + ".";
        } catch (error) {
          saveStatus.textContent = error.message || "Gagal menyimpan. Muat ulang hasil sesi untuk menghindari perubahan tertimpa.";
        } finally { saveButton.disabled = reportRecord.status === "final"; }
      });
      interim.appendChild(saveButton);
      interim.appendChild(saveStatus);
      section.appendChild(interim);
      detail.appendChild(section);
    }

    if (!renderedSessions) {
      const empty = document.createElement("section");
      empty.className = "rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900";
      empty.textContent = "Belum ada hasil Alat Test Psikologi dari Kuesioner Sesi 1, 2, atau 3 yang tersimpan untuk klien ini.";
      detail.appendChild(empty);
    }
  }

  async function loadResultsFallback() {
    const status = byId("clients-results-status");
    const list = byId("clients-results-list");
    if (!status || !list) return;
    if (typeof state === "undefined" || !state.counselorToken) {
      status.textContent = "Login konselor diperlukan untuk melihat hasil asesmen.";
      return;
    }
    status.textContent = "Memuat daftar klien…";
    try {
      const response = await fetch("/api/clients", { headers: { Authorization: "Bearer " + state.counselorToken, Accept: "application/json" } });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.ok || !Array.isArray(payload.clients)) throw new Error(payload.message || "Daftar klien tidak dapat dimuat.");
      list.replaceChildren();
      if (!payload.clients.length) {
        status.textContent = "Belum ada klien yang memiliki hasil kuesioner tersimpan.";
        return;
      }
      status.textContent = payload.clients.length + " klien tersedia. Pilih klien untuk membuka hasil Sesi 1–3.";
      payload.clients.forEach(client => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "w-full rounded-xl border border-slate-200 bg-white p-3 text-left";
        const name = document.createElement("span");
        name.className = "block text-sm font-bold text-slate-900";
        name.textContent = client.clientName || "Klien";
        const meta = document.createElement("span");
        meta.className = "mt-1 block text-xs text-slate-600";
        meta.textContent = String(client.clientId || "") + " • " + ((client.sessions || []).filter(key => ["sesi1","sesi2","sesi3"].includes(key)).map(key => key.toUpperCase()).join(", ") || "Belum ada hasil Sesi 1–3");
        button.append(name, meta);
        button.addEventListener("click", async () => {
          status.textContent = "Memuat hasil asesmen klien…";
          try {
            const detailResponse = await fetch("/api/client-session?clientId=" + encodeURIComponent(client.clientId), { headers: { Authorization: "Bearer " + state.counselorToken, Accept: "application/json" } });
            const detailPayload = await detailResponse.json().catch(() => ({}));
            if (!detailResponse.ok || !detailPayload.ok) throw new Error(detailPayload.message || "Hasil klien tidak dapat dimuat.");
            await renderFallbackClientResult(client, detailPayload.record || {});
            status.textContent = "Hasil asesmen " + (client.clientName || client.clientId) + " berhasil dimuat.";
          } catch (error) { status.textContent = error.message || "Hasil asesmen gagal dimuat."; }
        });
        list.appendChild(button);
      });
    } catch (error) {
      status.textContent = error.message || "Daftar klien gagal dimuat.";
    }
  }

  function activateResultsFallback() {
    if (typeof window.refreshSubmittedClients === "function") {
      window.refreshSubmittedClients();
      return;
    }
    window.refreshSubmittedClients = loadResultsFallback;
    loadResultsFallback();
  }

  function mountFallback() {
    if (!isAuthenticatedDashboard()) return;
    const panel = byId("clinician-report-panel");
    const main = byId("clinician-main-content");
    if (!panel || !main) return;

    let nav = byId("counselor-bottom-nav");
    let content = byId("dashboard-recovery-content") || main.querySelector(".dashboard-section-content");
    let existingPages = content ? Array.from(content.querySelectorAll(".dashboard-section-panel")) : [];
    if (nav && nav.querySelectorAll("[data-section]").length >= 5 && existingPages.length >= 5) {
      if (nav.parentElement !== panel) panel.appendChild(nav);
      makeStyles();
      nav.style.setProperty("display", "grid", "important");
      nav.style.setProperty("z-index", "2147482000", "important");
      nav.classList.add("dashboard-section-nav");
      existingPages.forEach((page, index) => {
        page.classList.toggle("is-active", page.classList.contains("is-active") || (!existingPages.some(p => p.classList.contains("is-active")) && index === 0));
      });
      // The primary layout can stop after mounting its five tabs but before
      // wiring the client-results loader. Reconcile the nested result panels
      // even on this fast path; never move the psychological panel beside its tab.
      const existingDocumentationPage = byId("dashboard-section-documentation");
      if (existingDocumentationPage) {
        createResultsPanel(existingDocumentationPage);
        const refresh = byId("btn-refresh-client-results");
        if (refresh && typeof window.refreshSubmittedClients !== "function" && !refresh.dataset.resultsBound) {
          refresh.addEventListener("click", activateResultsFallback);
          refresh.dataset.resultsBound = "true";
        }
        if (typeof window.refreshSubmittedClients !== "function") {
          window.refreshSubmittedClients = loadResultsFallback;
        }
        activateResultsFallback();
      }
      recoveryMounted = true;
      window.dispatchEvent(new CustomEvent("dashboard:recovered"));
      return;
    }

    if (recoveryMounted) return;
    makeStyles();

    const summary = byId("dashboard-summary-view");
    const sessionTools = byId("clinician-session-access");
    const affirmative = byId("clinician-lgbtq-tools");
    const documentation = byId("clinician-documentation");
    const summaryMenu = byId("client-summary-menu");
    const summaryWorkspace = byId("client-summary-workspace");
    const adultRecord = byId("adult-record-panel");

    let journal = byId("client-journaling-panel");
    if (!journal && window.ClientJournaling && typeof window.ClientJournaling.createExaminerPanel === "function") {
      journal = window.ClientJournaling.createExaminerPanel();
    }

    content = document.createElement("div");
    content.id = "dashboard-recovery-content";
    content.className = "dashboard-section-content";

    const definitions = [
      { id:"overview", label:"Ringkasan", icon:"▦", nodes:[summary] },
      { id:"psych-tests", label:"Alat Test Psikologi", icon:"☷", nodes:[sessionTools, journal] },
      { id:"documentation", label:"Hasil Asesmen", icon:"▤", nodes:[documentation] },
      { id:"worksheets", label:"Lembar Kerja Ringkasan", icon:"▧", nodes:[summaryMenu, summaryWorkspace] },
      { id:"adult-record", label:"Rekam Klien", icon:"✚", nodes:[adultRecord] }
    ];

    nav = document.createElement("nav");
    nav.id = "counselor-bottom-nav";
    nav.className = "dashboard-section-nav no-print";
    nav.setAttribute("aria-label", "Navigasi utama aplikasi");

    definitions.forEach((definition, index) => {
      const page = document.createElement("section");
      page.id = "dashboard-section-" + definition.id;
      page.className = "dashboard-section-panel" + (index === 0 ? " is-active" : "");
      page.setAttribute("role", "tabpanel");
      page.setAttribute("aria-label", definition.label);
      if (definition.id === "psych-tests") {
        const subnav = document.createElement("nav");
        subnav.id = "psych-tools-subnav";
        subnav.className = "grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4";
        subnav.setAttribute("aria-label", "Pilihan Alat Test Psikologi");
        subnav.innerHTML = '<button type="button" data-psych-tools-tab="questionnaire" aria-pressed="true">1. Kuesioner</button><button type="button" data-psych-tools-tab="journal" aria-pressed="false">2. Jurnaling Klien</button>';
        const questionnairePanel = document.createElement("section");
        questionnairePanel.id = "psych-tools-questionnaire";
        questionnairePanel.className = "psych-tools-subpanel";
        questionnairePanel.setAttribute("aria-label", "1. Kuesioner");
        const intro = document.createElement("div");
        intro.className = "rounded-2xl border border-indigo-100 bg-white/80 p-4 mb-4";
        intro.innerHTML='<h2 class="text-base font-bold text-slate-900">1. Kuesioner Asesmen Klinis</h2><p class="mt-1 text-sm text-slate-600">Kuesioner dua sesi dengan skoring otomatis, penyimpanan aman, Safe Mode, dan tautan pengisian klien.</p><p class="mt-2 text-xs text-slate-500">Terbitkan tautan khusus dari panel konselor. Tautan asesmen menggunakan akses perangkat terpisah dan tidak mengubah Jurnaling Klien.</p>';
        questionnairePanel.appendChild(intro);
        if (definition.nodes[0]) questionnairePanel.appendChild(definition.nodes[0]);
        const journalPanel = document.createElement("section");
        journalPanel.id = "psych-tools-journal";
        journalPanel.className = "psych-tools-subpanel";
        journalPanel.setAttribute("aria-label", "2. Jurnaling Klien");
        if (definition.nodes[1]) journalPanel.appendChild(definition.nodes[1]);
        page.appendChild(subnav);
        page.appendChild(questionnairePanel);
        page.appendChild(journalPanel);
        journalPanel.hidden = true;
        subnav.addEventListener("click", event => {
          const tab = event.target.closest("[data-psych-tools-tab]");
          if (!tab) return;
          const selected = tab.dataset.psychToolsTab;
          questionnairePanel.hidden = selected !== "questionnaire";
          journalPanel.hidden = selected !== "journal";
          subnav.querySelectorAll("[data-psych-tools-tab]").forEach(item => item.setAttribute("aria-pressed", String(item === tab)));
        });
      } else {
        definition.nodes.forEach(node => {
          if (node && node !== page) page.appendChild(node);
        });
      }
      if (definition.id === "documentation") {
        createResultsPanel(page);
        const refresh = byId("btn-refresh-client-results");
        if (refresh && !refresh.dataset.resultsBound) {
          refresh.addEventListener("click", activateResultsFallback);
          refresh.dataset.resultsBound = "true";
        }
      }
      content.appendChild(page);

      const button = document.createElement("button");
      button.type = "button";
      button.className = "dashboard-section-tab";
      button.dataset.section = definition.id;
      button.setAttribute("role", "tab");
      button.setAttribute("aria-controls", page.id);
      button.setAttribute("aria-selected", index === 0 ? "true" : "false");
      button.setAttribute("aria-label", definition.label);
      button.innerHTML = '<span class="dashboard-recovery-icon" aria-hidden="true">' + definition.icon + '</span><span>' + definition.label + '</span>';
      nav.appendChild(button);
    });

    let restoringFallbackHistory=false;
    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-section]");
      if (!button) return;
      const selected = button.dataset.section;
      const currentTab=nav.querySelector('[data-section][aria-selected="true"]');
      if(!restoringFallbackHistory&&currentTab!==button){
        try{history.pushState({asesmenAppShell:true,dashboardSection:selected},"",window.location.href);}catch(_){}
      }
      nav.querySelectorAll("[data-section]").forEach(tab => tab.setAttribute("aria-selected", tab === button ? "true" : "false"));
      content.querySelectorAll(".dashboard-section-panel").forEach(page => page.classList.toggle("is-active", page.id === "dashboard-section-" + selected));
      if (selected === "documentation" && window.refreshSubmittedClients) window.refreshSubmittedClients();
      if (selected === "adult-record") {
        if (adultRecord) adultRecord.classList.remove("hidden");
        if (typeof window.openAdultClinicalRecord === "function") window.requestAnimationFrame(() => window.openAdultClinicalRecord());
      }
      window.dispatchEvent(new CustomEvent("dashboard:section-changed", { detail:{ section:selected } }));
    });

    window.addEventListener("popstate",event=>{
      const selected=event.state&&event.state.dashboardSection;
      if(!selected)return;
      const target=nav.querySelector('[data-section="'+selected+'"]');
      if(!target||target.getAttribute("aria-selected")==="true")return;
      restoringFallbackHistory=true;
      target.click();
      restoringFallbackHistory=false;
    });

    // Keep any unrecognized original dashboard block reachable rather than discarding it.
    const known = new Set([summary, sessionTools, documentation, summaryMenu, summaryWorkspace, adultRecord, journal].filter(Boolean));
    Array.from(main.children).forEach(node => {
      if (node === content || node.id === "dashboard-recovery-content") return;
      if (known.has(node) || Array.from(known).some(item => node.contains && node.contains(item))) return;
      const extras = content.querySelector("#dashboard-section-documentation");
      if (extras && node.parentElement === main) extras.appendChild(node);
    });

    main.replaceChildren(content);
    panel.appendChild(nav);
    if (journal && window.ClientJournaling && !journal.dataset.examinerMounted) {
      try {
        window.ClientJournaling.mountExaminer(journal);
        journal.dataset.examinerMounted = "true";
      } catch (error) {
        console.error("Jurnaling Klien gagal dipasang; workspace lain tetap tersedia:", error);
      }
    }

    nav.style.setProperty("display", "grid", "important");
    nav.style.setProperty("z-index", "2147482000", "important");
    recoveryMounted = true;
    if (typeof window.refreshSubmittedClients !== "function") window.refreshSubmittedClients = loadResultsFallback;
    activateResultsFallback();
    window.dispatchEvent(new CustomEvent("dashboard:recovered"));
  }

  function attempt() {
    try { mountFallback(); }
    catch (error) { console.error("Pemulihan dashboard gagal:", error); }
  }

  const start = () => {
    attempt();
    const watchIds = ["view-clinician", "clinician-auth-box", "clinician-report-panel"];
    const observer = new MutationObserver(attempt);
    watchIds.map(byId).filter(Boolean).forEach(node => observer.observe(node, { attributes:true, attributeFilter:["class","aria-hidden"] }));
    window.addEventListener("pageshow", attempt);
    window.addEventListener("dashboard:recovered", () => {
      if (window.GeneralAIAssistant && typeof window.GeneralAIAssistant.refreshVisibility === "function") window.GeneralAIAssistant.refreshVisibility();
    });
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once:true });
  else start();
})();
