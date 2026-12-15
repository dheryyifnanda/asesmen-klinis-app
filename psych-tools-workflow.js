(function () {
  "use strict";

  const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
  const $ = (id, root) => root && root !== document ? root.querySelector("#" + id) : document.getElementById(id);
  const getState = () => (typeof state !== "undefined" ? state : null);
  let mountedRoot = null;
  let clients = [];
  let loadingClients = false;

  const STYLE_ID = "psych-tools-workflow-style";
  function addStyles() {
    if ($(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "#psych-tools-workflow-root{display:grid;gap:14px;width:100%;min-width:0}",
      "#psych-tools-workflow-root .ptw-shell{padding:clamp(14px,2.5vw,22px);border:1px solid #dce7f5;border-radius:22px;background:linear-gradient(145deg,rgba(255,255,255,.96),rgba(239,245,255,.88));box-shadow:0 12px 30px rgba(20,43,74,.07)}",
      "#psych-tools-workflow-root .ptw-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}",
      "#psych-tools-workflow-root .ptw-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:16px;border:1px solid #dce6f3;border-radius:17px;background:rgba(255,255,255,.88)}",
      "#psych-tools-workflow-root .ptw-card.ptw-primary{border:1.5px solid #53275F;background:#fff}",
      "#psych-tools-workflow-root .ptw-card h3{margin:0;color:#142b4a;font-size:15px;font-weight:800;line-height:1.35}",
      "#psych-tools-workflow-root .ptw-card p{margin:0;color:#5b6b80;font-size:12px;line-height:1.55}",
      "#psych-tools-workflow-root .ptw-muted{color:#64748b;font-size:11px;line-height:1.5}",
      "#psych-tools-workflow-root .ptw-row{display:flex;align-items:center;gap:9px;min-width:0;flex-wrap:wrap}",
      "#psych-tools-workflow-root .ptw-select{width:100%;min-width:0;border:1px solid #cbd9ec;border-radius:11px;background:#fff;padding:11px 12px;color:#142b4a;font-size:13px}",
      "#psych-tools-workflow-root .ptw-button{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:42px;border:1px solid #cbd9ec;border-radius:11px;padding:10px 13px;background:#fff;color:#214d85;font-size:12px;font-weight:750;cursor:pointer;transition:background .15s,border-color .15s}",
      "#psych-tools-workflow-root .ptw-button.primary{border-color:#53275F;background:#53275F;color:#fff}",
      "#psych-tools-workflow-root .ptw-button:disabled{opacity:.48;cursor:not-allowed}",
      "#psych-tools-workflow-root .ptw-button:focus-visible,#psych-tools-workflow-root .ptw-select:focus-visible{outline:3px solid rgba(23,111,200,.25);outline-offset:2px}",
      "#psych-tools-workflow-root .ptw-status{min-height:17px;color:#475569;font-size:11px;line-height:1.5}",
      "#psych-tools-workflow-root .ptw-status[data-tone=success]{color:#087443}",
      "#psych-tools-workflow-root .ptw-status[data-tone=error]{color:#b42318}",
      "#psych-tools-workflow-root .ptw-banner{display:flex;gap:10px;align-items:flex-start;border:1px solid #c6dcfa;border-radius:13px;padding:12px;background:#eef5ff;color:#244c82;font-size:12px;line-height:1.5}",
      "#psych-tools-workflow-root .ptw-list{display:grid;gap:7px;max-height:330px;overflow:auto;padding-right:3px}",
      "#psych-tools-workflow-root .ptw-instrument{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;border:1px solid #e1e9f3;border-radius:11px;padding:9px 10px;background:#fff}",
      "#psych-tools-workflow-root .ptw-instrument strong{display:block;color:#233b5b;font-size:12px}",
      "#psych-tools-workflow-root .ptw-instrument small{display:block;margin-top:3px;color:#718096;font-size:10px;line-height:1.4}",
      "#psych-tools-workflow-root .ptw-tag{flex:none;border-radius:999px;padding:4px 8px;background:#fef3c7;color:#92400e;font-size:9px;font-weight:800}",
      "#psych-tools-workflow-root .ptw-tag.paused{background:#fff1f0;color:#a12b24}",
      "#psych-tools-workflow-root .ptw-tag.ready{background:#dcfce7;color:#166534}",
      "#psych-tools-workflow-root .ptw-lock-note{border-radius:10px;background:#f2f4f7;padding:9px 10px;color:#68778c;font-size:11px}",
      "#client-journaling-panel[data-ptw-managed=true]{margin-top:12px}",
      "@media(max-width:700px){#psych-tools-workflow-root .ptw-grid{grid-template-columns:minmax(0,1fr)}#psych-tools-workflow-root .ptw-card{padding:14px}}"
    ].join("");
    document.head.appendChild(style);
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  function currentClientId() {
    const s = getState();
    const value = s && s.clientId ? String(s.clientId).trim() : "";
    return ID_PATTERN.test(value) ? value : "";
  }

  function isCounselorReady() {
    const s = getState();
    return Boolean(s && s.counselorToken && s.clinicianUnlocked);
  }

  function createCard(id, title, description, className) {
    const card = element("section", "ptw-card" + (className ? " " + className : ""));
    card.id = id;
    card.append(element("h3", "", title));
    card.append(element("p", "", description));
    return card;
  }

  function createButton(id, label, className) {
    const button = element("button", "ptw-button" + (className ? " " + className : ""), label);
    button.type = "button";
    button.id = id;
    return button;
  }

  function buildRoot(sessionTools, page) {
    const legacyIdInput = $("client-id-custom-input", sessionTools);
    const newIdButton = $("btn-new-client-id", sessionTools);
    const telecounselingButton = $("btn-open-telecounseling", sessionTools);
    const legacyClientStatus = $("clinician-client-status", sessionTools);
    const journalPanel = $("client-journaling-panel");

    const root = element("section", "ptw-shell");
    root.id = "psych-tools-workflow-root";
    root.setAttribute("aria-label", "Alur Alat Tes Psikologi");
    const header = element("div", "space-y-1");
    header.append(element("p", "text-xs font-extrabold uppercase tracking-wider text-blue-700", "PUSAT INSTRUMEN ASESMEN"));
    header.append(element("h2", "text-lg font-extrabold text-slate-900", "Alat Tes Psikologi"));
    header.append(element("p", "text-xs text-slate-600", "Pilih atau buat ID Klien terlebih dahulu. Setiap tautan yang tersedia akan terhubung dengan klien aktif."));
    root.append(header);

    const activeBanner = element("div", "ptw-banner");
    activeBanner.id = "psych-tools-active-client-banner";
    activeBanner.setAttribute("role", "status");
    activeBanner.setAttribute("aria-live", "polite");
    root.append(activeBanner);

    const grid = element("div", "ptw-grid");
    const idCard = createCard("psych-tools-id-card", "1. Buat ID Klien", "ID Klien digunakan untuk menghubungkan data asesmen, tautan yang dibagikan, dan jurnaling pada satu identitas klien.", "ptw-primary");
    const idActions = element("div", "ptw-row");
    const newIdSlot = element("div", "flex-1 min-w-0");
    newIdSlot.id = "psych-tools-new-id-slot";
    if (newIdButton) {
      newIdButton.className = "ptw-button primary w-full";
      newIdButton.textContent = "＋ Buat ID Klien Baru";
      newIdButton.setAttribute("aria-label", "Buat ID Klien baru");
      newIdSlot.append(newIdButton);
    } else {
      const fallback = createButton("psych-tools-new-id-missing", "Buat ID Klien Baru", "primary");
      fallback.disabled = true;
      newIdSlot.append(fallback);
    }
    idActions.append(newIdSlot);
    const teleSlot = element("div", "");
    teleSlot.id = "psych-tools-telecounseling-slot";
    if (telecounselingButton) {
      telecounselingButton.className = "ptw-button";
      telecounselingButton.textContent = "Telekonseling";
      teleSlot.append(telecounselingButton);
    }
    idActions.append(teleSlot);
    idCard.append(idActions);
    const createdId = element("p", "ptw-status");
    createdId.id = "psych-tools-created-client-id";
    createdId.hidden = true;
    createdId.setAttribute("aria-live", "polite");
    idCard.append(createdId);
    if (legacyClientStatus) idCard.append(legacyClientStatus);
    if (legacyIdInput) {
      legacyIdInput.value = currentClientId();
      legacyIdInput.setAttribute("aria-hidden", "true");
      legacyIdInput.tabIndex = -1;
      legacyIdInput.style.cssText = "position:absolute!important;width:1px!important;height:1px!important;opacity:0!important;pointer-events:none!important";
      idCard.append(legacyIdInput);
    }
    grid.append(idCard);

    const selectCard = createCard("psych-tools-select-client-card", "2. Pilih ID Klien Tersimpan", "Pilih identitas klien yang sudah pernah dibuat. Data klien akan dimuat dan diverifikasi dari server sebelum fitur terkait digunakan.");
    const selectLabel = element("label", "text-xs font-bold text-slate-700", "Daftar ID Klien");
    selectLabel.htmlFor = "psych-tools-client-select";
    selectCard.append(selectLabel);
    const select = document.createElement("select");
    select.id = "psych-tools-client-select";
    select.className = "ptw-select";
    select.setAttribute("aria-label", "Pilih ID Klien tersimpan");
    const placeholder = element("option", "", "Memuat daftar klien…");
    placeholder.value = "";
    placeholder.disabled = true;
    select.append(placeholder);
    selectCard.append(select);
    const idStatus = element("p", "ptw-status", "Daftar ID Klien akan dimuat setelah sesi konselor terverifikasi.");
    idStatus.id = "psych-tools-client-status";
    idStatus.setAttribute("role", "status");
    idStatus.setAttribute("aria-live", "polite");
    selectCard.append(idStatus);
    grid.append(selectCard);

    const questionnaireCard = createCard("psych-tools-questionnaire-card", "3. Kuesioner", "Terdapat 25 sesi kuesioner dengan tautan terpisah. Sesi 5–13 dan 15 adalah formulir eksploratif orisinal aplikasi; Sesi 14 memuat tujuh instrumen Psikologi Komunikasi (140 butir); Sesi 16 memuat 19 instrumen laporan diri Psikologi Kognitif/kepribadian (442 butir); MBTI 40 butir tersedia terpisah pada Menu 6, sedangkan Sesi 17 memuat empat instrumen orisinal (80 butir) untuk EI/EQ, empati, pemecahan masalah, dan pengelolaan kemarahan; Sesi 22 memuat PMNT-24 untuk eksplorasi makna hidup, nilai, dan tujuan pribadi; Sesi 23 memuat KSD-24 untuk eksplorasi kesejahteraan digital; Sesi 24 memuat KSM-24 untuk pemetaan kesejahteraan sosial masyarakat; Sesi 25 memuat eksplorasi naratif orisinal untuk klien dewasa. Seluruh formulir eksploratif belum tervalidasi.");
    const questionnaireList = element("div", "ptw-list");
    questionnaireList.id = "psych-tools-questionnaire-list";
    questionnaireCard.append(questionnaireList);
    const questionnaireNotice = element("div", "ptw-lock-note", "Sesi 1–25 dapat dibagikan secara terpisah. K1 dan K2 tersedia pada bagian Khusus HIV & Psikososial HIV dengan tautan, persetujuan, dan penyimpanan tersendiri.");
    questionnaireNotice.id = "psych-tools-questionnaire-notice";
    questionnaireCard.append(questionnaireNotice);
    grid.append(questionnaireCard);

    const hivCard = createCard("psych-tools-hiv-card", "4. Khusus HIV & Psikososial HIV", "Area khusus untuk instrumen asesmen HIV dan aspek psikososial yang terkait.");
    const hivToolsHost = element("div", "space-y-3");
    hivToolsHost.id = "psych-tools-hiv-tools";
    hivToolsHost.setAttribute("aria-live", "polite");
    hivCard.append(hivToolsHost);
    const hivAction = createButton("psych-tools-hiv-archive", "Lihat Hasil Tersimpan");
    hivAction.disabled = true;
    hivCard.append(hivAction);
    grid.append(hivCard);

    const journalCard = createCard("psych-tools-journal-card", "5. Jurnaling Klien", "Bagikan tautan jurnal 30 hari yang sudah terhubung dengan ID Klien aktif. Sistem akan menyalin tautan secara otomatis.");
    const journalButton = createButton("psych-tools-share-journal", "Bagikan Jurnal Klien", "primary");
    journalCard.append(journalButton);
    const journalReviewButton = createButton("psych-tools-open-journal-review", "Buka Panel Tinjauan Jurnal");
    journalCard.append(journalReviewButton);
    const journalStatus = element("p", "ptw-status", "Pilih atau buat ID Klien untuk menerbitkan tautan jurnal atau membuka panel tinjauan.");
    journalStatus.id = "psych-tools-journal-status";
    journalStatus.setAttribute("role", "status");
    journalStatus.setAttribute("aria-live", "polite");
    journalCard.append(journalStatus);

    grid.append(journalCard);

    const personalityCard = createCard(
      "psych-tools-personality-card",
      "6. Kepribadian, Preferensi & Pola Relasi",
      "Ruang asesmen mandiri untuk eksplorasi preferensi kepribadian dan pola relasi. Instrumen dan hasil tersimpan terpisah dari Sesi Kuesioner 1–25."
    );
    const personalityIntro = element("p", "ptw-muted", "Pilih instrumen yang akan dibagikan kepada klien. Gunakan hasil sebagai bahan refleksi dan diskusi, bukan diagnosis atau dasar tunggal keputusan klinis.");
    personalityCard.append(personalityIntro);
    const personalityList = element("div", "ptw-list");
    personalityList.id = "psych-tools-personality-list";
    const personalityItems = [
      {id:"mbti40",name:"MBTI-40-ID",detail:"40 butir dari PDF yang diberikan · 4 dimensi preferensi · 16 profil · refleksi non-diagnostik",active:true},
      {id:"big5",name:"Big Five",detail:"30 butir orisinal · 5 domain · eksploratif · belum tervalidasi atau normatif",active:true},
      {id:"hexaco",name:"HEXACO",detail:"36 butir orisinal · 6 domain · eksploratif · belum tervalidasi atau normatif",active:true},
      {id:"via",name:"VIA Character Strengths",detail:"24 butir orisinal · 24 kekuatan karakter · satu butir per kekuatan · interpretasi sangat terbatas",active:true},
      {id:"attachment",name:"Pola Kelekatan (Attachment)",detail:"24 butir orisinal · 4 pola relasi · eksploratif · bukan klasifikasi klinis",active:true},
      {id:"love-language",name:"Love Languages",detail:"25 butir orisinal · 5 preferensi ekspresi afeksi · menghormati persetujuan dan batas pribadi",active:true},
      {id:"disc",name:"DISC",detail:"24 butir orisinal · 4 kecenderungan perilaku · bukan edisi resmi atau alat seleksi kerja",active:true}
    ];
    const personalityNote = document.createElement("p");
    personalityNote.className = "psych-tools-personality-note";
    personalityNote.textContent = "MBTI-40-ID menggunakan 40 butir dari PDF yang Anda berikan. Enam modul lainnya adalah bank butir orisinal eksploratif aplikasi, belum memiliki validasi psikometrik atau norma lokal, dan bukan edisi resmi instrumen berlisensi. Gunakan sebagai bahan refleksi dan diskusi konseling, bukan diagnosis atau dasar keputusan tunggal.";
    const personalityList = document.createElement("div");
    personalityList.className = "psych-tools-personality-list";
    personalityItems.forEach(function(item){
      const row = document.createElement("div");
      row.className = "psych-tools-personality-item";
      const info = document.createElement("div");
      info.className = "psych-tools-personality-item-info";
      const title = document.createElement("strong");
      title.textContent = item.name;
      const detail = document.createElement("p");
      detail.textContent = item.detail;
      info.append(title, detail);

      const actions = document.createElement("div");
      actions.className = "psych-tools-personality-item-actions";
      const status = document.createElement("p");
      status.id = "psych-tools-personality-" + item.id + "-status";
      status.className = "psych-tools-personality-item-status";
      status.textContent = "Pilih klien untuk menerbitkan tautan atau melihat hasil.";

      const issue = createButton("psych-tools-personality-" + item.id + "-issue", "Buat & Salin Tautan", async function(){
        issue.disabled = true;
        status.textContent = "Menerbitkan tautan " + item.name + "…";
        try {
          const result = await window.createAndCopyQuestionnaireLink("personality-" + item.id, true);
          status.textContent = result && result.url
            ? "Tautan " + item.name + " berhasil dibuat dan disalin. Berlaku 7 hari."
            : "Tautan belum berhasil dibuat. Periksa identitas klien dan coba kembali.";
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Tautan belum berhasil dibuat.";
        } finally {
          renderClientState(root);
        }
      });
      issue.dataset.personalityIssue = item.id;
      issue.disabled = true;

      const results = createButton("psych-tools-personality-" + item.id + "-results", "Lihat Hasil Tersimpan", async function(){
        results.disabled = true;
        status.textContent = "Memuat hasil " + item.name + "…";
        try {
          const clientId = currentClientId();
          if (!clientId) throw new Error("Pilih klien terlebih dahulu.");
          const appState = getState();
          const response = await fetch("/api/personality-submission?clientId=" + encodeURIComponent(clientId) + "&instrumentId=" + encodeURIComponent(item.id), {
            headers: appState && appState.counselorToken ? { Authorization: "Bearer " + appState.counselorToken } : {}
          });
          const data = await response.json();
          if (!response.ok || !data || data.ok !== true) throw new Error(data && data.message ? data.message : "Hasil belum dapat dimuat.");
          const latest = Array.isArray(data.submissions) ? data.submissions[0] : null;
          if (!latest) {
            status.textContent = "Belum ada hasil " + item.name + " tersimpan untuk klien ini.";
            return;
          }
          const result = latest.result || {};
          let summary = "";
          if (result.code) {
            const tied = (result.dimensions || []).filter(function(d){ return d.tied; });
            summary = (result.requiresCounselorReview || tied.length ? "Kode sementara " : "Kode ") + result.code;
            if (tied.length) summary += " · perlu klarifikasi: " + tied.map(function(d){ return d.name + " (butir " + (d.tieItemNumber || "awal") + ")"; }).join(", ");
          } else {
            const scores = Array.isArray(result.scores) ? result.scores.slice() : [];
            scores.sort(function(a,b){ return Number(b.scorePercent || 0) - Number(a.scorePercent || 0); });
            summary = scores.slice(0, 4).map(function(d){ return d.label + " " + d.scorePercent + "/100"; }).join(" · ");
          }
          status.textContent = "Hasil terbaru " + (latest.participantName || "Klien") + " · " + summary + " · " + new Date(latest.completedAt).toLocaleString("id-ID");
        } catch (error) {
          status.textContent = error && error.message ? error.message : "Hasil belum dapat dimuat.";
        } finally {
          renderClientState(root);
        }
      });
      results.dataset.personalityResults = item.id;
      results.disabled = true;

      actions.append(issue, results);
      row.append(info, actions, status);
      personalityList.append(row);
    });
    personalityCard.append(personalityNote, personalityList);
    const personalityNotice = element("p", "ptw-lock-note", "Status aktif saat ini: MBTI 40 butir dari PDF pengguna. Instrumen lain belum dibuka untuk klien sampai butir, skoring, hak penggunaan, dan penyimpanan mandirinya selesai diverifikasi.");
    personalityCard.append(personalityNotice);
    grid.append(personalityCard);



    root.append(grid);
    const footer = element("div", "ptw-banner", "Tautan kuesioner terikat pada ID klien dan sesi yang dipilih. Jawaban setiap sesi disimpan dan ditinjau secara terpisah.");
    footer.id = "psych-tools-workflow-note";
    root.append(footer);

    const hiddenCompatibility = element("div", "");
    hiddenCompatibility.id = "psych-tools-legacy-controls";
    hiddenCompatibility.hidden = true;
    sessionTools.replaceChildren(root, hiddenCompatibility);
    if (page && sessionTools.parentElement !== page) page.appendChild(sessionTools);

    if (journalPanel) {
      journalPanel.dataset.ptwManaged = "true";
      journalPanel.hidden = true;
      if (page) page.appendChild(journalPanel);
    }

    // Remove the former two-tab layout after moving its functional modules.
    const oldSubnav = $("psych-tools-subnav");
    const oldQuestionnaire = $("psych-tools-questionnaire");
    const oldJournalWrap = $("psych-tools-journal");
    if (oldSubnav) oldSubnav.remove();
    if (oldQuestionnaire && oldQuestionnaire !== sessionTools) oldQuestionnaire.remove();
    if (oldJournalWrap && oldJournalWrap !== journalPanel) oldJournalWrap.remove();

    mountedRoot = root;
    bind(root);
    renderCatalog(root);
    renderClientState(root);
    window.dispatchEvent(new CustomEvent("psych-tools:mounted"));
    return root;
  }

  function renderCatalog(root) {
    const list = $("psych-tools-questionnaire-list", root);
    if (!list) return;
    list.replaceChildren();
    let catalog = [];
    try {
      catalog = typeof window.getPsychToolsSessionCatalog === "function"
        ? window.getPsychToolsSessionCatalog()
        : [];
    } catch (_) { catalog = []; }

    if (!catalog.length) {
      list.append(element("p", "ptw-muted", "Katalog sesi belum tersedia."));
      return;
    }
    catalog.forEach((item, index) => {
      const row = element("div", "ptw-instrument");
      const details = element("div", "");
      const menuNumber = index < 5 ? index + 1 : index + 2;
      details.append(element("strong", "", menuNumber + ". " + (item.label || item.key) + " — " + (item.title || "Sesi asesmen")));
      if (item.subtitle) details.append(element("small", "", item.subtitle));
      const tag = element("span", "ptw-tag " + (item.enabled ? "ready" : "paused"), item.statusLabel || "Belum dapat diluncurkan");
      tag.setAttribute("title", item.statusExplanation || "Status kesiapan sesi belum tersedia.");
      const explanation = element("small", "ptw-muted", item.statusExplanation || "Sesi belum dapat diluncurkan.");
      details.append(explanation);
      if (item.enabled && /^sesi(?:[1-9]|1[0-9]|2[0-5])$/.test(item.key)) {
        const clientState = getState();
        const canIssue = Boolean(currentClientId() && isCounselorReady() && clientState && clientState.clientAccessReady === true);
        const actions = element("div", "ptw-row");
        const issueButton = element("button", "ptw-button primary", "Buat & Salin Tautan");
        issueButton.type = "button";
        issueButton.disabled = !canIssue;
        issueButton.title = canIssue ? "Terbitkan tautan khusus " + item.label + " untuk ID Klien aktif." : "Pilih dan verifikasi ID Klien terlebih dahulu.";
        const issueStatus = element("small", "ptw-muted", canIssue ? "Tautan berlaku 7 hari." : "Pilih ID Klien untuk membuka fitur berbagi.");
        issueButton.addEventListener("click", async function () {
          if (issueButton.disabled) return;
          issueButton.disabled = true;
          issueButton.textContent = "Membuat tautan…";
          try {
            if (typeof window.createAndCopyQuestionnaireLink !== "function") throw new Error("Fitur tautan belum siap. Muat ulang halaman.");
            const result = await window.createAndCopyQuestionnaireLink(item.key, true);
            issueStatus.textContent = result.message + " " + result.url;
            issueStatus.dataset.tone = "success";
            issueButton.textContent = "Buat Tautan Baru";
          } catch (error) {
            issueStatus.textContent = error && error.message ? error.message : "Tautan belum berhasil dibuat.";
            issueStatus.dataset.tone = "error";
            issueButton.textContent = "Coba Lagi";
          } finally {
            const latest = getState();
            issueButton.disabled = !(currentClientId() && isCounselorReady() && latest && latest.clientAccessReady === true);
          }
        });
        actions.append(issueButton, issueStatus);
        details.append(actions);
      }
      row.append(details, tag);
      list.append(row);
    });
  }

  function setStatus(id, message, tone) {
    const node = $(id, mountedRoot || document);
    if (!node) return;
    node.textContent = message || "";
    node.dataset.tone = tone || "";
    node.dataset.manualStatus = "true";
  }

  function renderClientState(root) {
    const id = currentClientId();
    const clientState = getState();
    const ready = Boolean(id && isCounselorReady() && clientState && clientState.clientAccessReady === true);
    const banner = $("psych-tools-active-client-banner", root);
    const select = $("psych-tools-client-select", root);
    const status = $("psych-tools-client-status", root);
    const createdId = $("psych-tools-created-client-id", root);
    const journalButton = $("psych-tools-share-journal", root);
    const newButton = $("btn-new-client-id", root);
    const teleButton = $("btn-open-telecounseling", root);
    const questionnaireCard = $("psych-tools-questionnaire-card", root);
    const hivCard = $("psych-tools-hiv-card", root);
    const journalCard = $("psych-tools-journal-card", root);
    const personalityCard = $("psych-tools-personality-card", root);

    if (banner) {
      banner.textContent = ready
        ? "✓ ID Klien aktif: " + id + ". Tautan jurnal berikutnya akan menggunakan ID ini."
        : "Pilih klien tersimpan atau buat ID Klien baru untuk membagikan tautan sesi kuesioner.";
    }
    if (status && !status.dataset.manualStatus) {
      status.textContent = ready
        ? "ID Klien aktif telah dimuat dan diverifikasi dari server."
        : "Pilih ID tersimpan atau buat ID baru. Pemilihan akan diverifikasi ke server.";
      status.dataset.tone = ready ? "success" : "";
    }
    if (createdId) {
      createdId.hidden = !id;
      createdId.textContent = id ? "ID Klien dipilih: " + id : "";
    }
    if (select) {
      select.disabled = !isCounselorReady() || loadingClients;
      if (id && Array.from(select.options).some(option => option.value === id)) select.value = id;
      else select.value = "";
    }
    if (newButton) newButton.disabled = !isCounselorReady() || newButton.dataset.creating === "true";
    if (teleButton) teleButton.disabled = !ready;
    if (journalButton) journalButton.disabled = !ready;
    const journalReviewButton = $("psych-tools-open-journal-review", root);
    if (journalReviewButton) journalReviewButton.disabled = !ready;
    [questionnaireCard, hivCard, journalCard, personalityCard].forEach(card => {
      if (card) card.classList.toggle("opacity-60", !ready);
    });
    const hivAction = $("psych-tools-hiv-archive", root);
    if (hivAction) hivAction.disabled = !ready;
    renderCatalog(root);
    if (root && typeof root.querySelectorAll === "function") {
      root.querySelectorAll("[data-personality-issue], [data-personality-results]").forEach(function(button){
        button.disabled = !ready;
      });
    }
  }

  function bind(root) {
    const select = $("psych-tools-client-select", root);
    if (select) {
      select.addEventListener("change", async () => {
        const selectedId = select.value;
        if (!selectedId) return;
        select.disabled = true;
        setStatus("psych-tools-client-status", "Memuat data klien " + selectedId + "…");
        try {
          if (typeof window.selectCounselorClient !== "function") throw new Error("Modul pemilihan ID Klien belum siap. Muat ulang halaman.");
          await window.selectCounselorClient(selectedId);
          setStatus("psych-tools-client-status", "ID Klien " + selectedId + " berhasil dipilih.", "success");
          setStatus("psych-tools-journal-status", "Tautan jurnal akan menggunakan ID Klien " + selectedId + ".");
        } catch (error) {
          setStatus("psych-tools-client-status", error.message || "Data klien belum berhasil dimuat.", "error");
        } finally {
          select.disabled = false;
          renderClientState(root);
        }
      });
    }

    const hivAction = $("psych-tools-hiv-archive", root);
    if (hivAction && hivAction.dataset.bound !== "true") {
      hivAction.dataset.bound = "true";
      hivAction.addEventListener("click", () => {
        const nav = document.querySelector('#counselor-bottom-nav [data-section="documentation"]');
        if (nav) nav.click();
        const researchTab = document.querySelector('[data-results-tab="research"]');
        if (researchTab) researchTab.click();
      });
    }

    const journalReviewButton = $("psych-tools-open-journal-review", root);
    if (journalReviewButton) {
      journalReviewButton.addEventListener("click", () => {
        if (!isCounselorReady() || !currentClientId()) {
          setStatus("psych-tools-journal-status", "Pilih atau buat ID Klien terlebih dahulu.", "error");
          return;
        }
        const journalPanel = $("client-journaling-panel");
        if (!journalPanel) {
          setStatus("psych-tools-journal-status", "Panel tinjauan jurnal belum tersedia. Muat ulang halaman.", "error");
          return;
        }
        journalPanel.hidden = !journalPanel.hidden;
        journalReviewButton.textContent = journalPanel.hidden ? "Buka Panel Tinjauan Jurnal" : "Tutup Panel Tinjauan Jurnal";
        if (!journalPanel.hidden) {
          journalPanel.scrollIntoView({ behavior:"smooth", block:"start" });
          setStatus("psych-tools-journal-status", "Panel tinjauan jurnal dibuka untuk ID Klien aktif " + currentClientId() + ".", "success");
        } else {
          setStatus("psych-tools-journal-status", "Panel tinjauan jurnal ditutup.");
        }
      });
    }

    const journalButton = $("psych-tools-share-journal", root);
    if (journalButton) {
      journalButton.addEventListener("click", async () => {
        const id = currentClientId();
        if (!isCounselorReady() || !id) {
          setStatus("psych-tools-journal-status", "Pilih atau buat ID Klien terlebih dahulu.", "error");
          return;
        }
        if (!window.ClientJournaling || typeof window.ClientJournaling.createAndCopyShareLink !== "function") {
          setStatus("psych-tools-journal-status", "Modul Jurnaling belum siap. Muat ulang halaman.", "error");
          return;
        }
        journalButton.disabled = true;
        journalButton.textContent = "Menerbitkan tautan…";
        setStatus("psych-tools-journal-status", "Membuat tautan aman untuk " + id + "…");
        try {
          const result = await window.ClientJournaling.createAndCopyShareLink();
          setStatus("psych-tools-journal-status",
            result.copied
              ? "Tautan aman berhasil diterbitkan untuk ID " + result.clientId + " dan otomatis disalin. Berlaku 30 hari."
              : "Tautan berhasil dibuat untuk " + result.clientId + ", tetapi clipboard tidak tersedia. Buka kolom tautan di panel jurnal untuk menyalin manual.",
            result.copied ? "success" : "error");
          const journalPanel = $("client-journaling-panel");
          if (journalPanel && !result.copied) {
            journalPanel.hidden = false;
            journalPanel.scrollIntoView({ behavior:"smooth", block:"center" });
          }
        } catch (error) {
          setStatus("psych-tools-journal-status", error.message || "Penerbitan tautan jurnal gagal.", "error");
        } finally {
          journalButton.disabled = false;
          journalButton.textContent = "Bagikan Jurnal Klien";
          renderClientState(root);
        }
      });
    }
  }

  async function refreshClients() {
    const root = $("psych-tools-workflow-root");
    if (!root || !isCounselorReady()) return [];
    if (loadingClients) return clients;
    loadingClients = true;
    renderClientState(root);
    const select = $("psych-tools-client-select", root);
    const status = $("psych-tools-client-status", root);
    try {
      const s = getState();
      const response = await fetch("/api/clients", {
        method:"GET",
        headers:{ Authorization:"Bearer " + s.counselorToken, Accept:"application/json" },
        cache:"no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new Error("Sesi konselor berakhir. Login kembali untuk memuat daftar klien.");
      }
      if (!response.ok || !data.ok || !Array.isArray(data.clients)) {
        throw new Error(data.message || "Daftar klien tersimpan belum dapat dimuat.");
      }
      clients = data.clients.filter(item => item && ID_PATTERN.test(String(item.clientId || "")));
      const activeId = currentClientId();
      if (activeId && !clients.some(item => item.clientId === activeId)) {
        // Keep a previously used local selection visible, but never pretend it
        // exists on the server: selecting it will be verified by the session API.
        clients.unshift({ clientId:activeId, clientName:"Klien tersimpan pada perangkat", localSelection:true });
      }
      select.replaceChildren();
      const first = element("option", "", "Pilih ID Klien tersimpan…");
      first.value = "";
      select.append(first);
      clients.forEach(client => {
        const option = element("option", "",
          (client.clientName || "Klien tanpa nama") + " • " + client.clientId +
          (client.localSelection ? " • verifikasi diperlukan" : ""));
        option.value = client.clientId;
        select.append(option);
      });
      if (activeId && Array.from(select.options).some(option => option.value === activeId)) select.value = activeId;
      else select.value = "";
      if (status) {
        status.textContent = data.clients.length + " klien tersedia dari server. Data lama tetap dipertahankan.";
        status.dataset.tone = "success";
      }
      renderClientState(root);
      return clients;
    } catch (error) {
      if (status) {
        status.textContent = error.message || "Daftar klien gagal dimuat.";
        status.dataset.tone = "error";
      }
      return [];
    } finally {
      loadingClients = false;
      renderClientState(root);
    }
  }

  window.refreshPsychToolsClientList = refreshClients;

  function mount() {
    const sessionTools = $("clinician-session-access");
    const page = $("dashboard-section-psych-tests");
    if (!sessionTools || !page) return false;
    const existing = $("psych-tools-workflow-root");
    if (existing && existing.isConnected) {
      mountedRoot = existing;
      if (sessionTools.parentElement !== page) page.appendChild(sessionTools);
      const journal = $("client-journaling-panel");
      if (journal && journal.parentElement !== page) page.appendChild(journal);
      renderClientState(existing);
      // A recovery can preserve the workflow root while replacing its child
      // panel. Re-emit the mount event so dependent modules can reattach.
      window.dispatchEvent(new CustomEvent("psych-tools:mounted"));
      return true;
    }
    addStyles();
    const root = buildRoot(sessionTools, page);
    if (isCounselorReady()) refreshClients();
    return Boolean(root);
  }

  document.addEventListener("DOMContentLoaded", mount);
  window.addEventListener("dashboard:recovered", mount);
  window.addEventListener("dashboard:section-changed", event => {
    if (event.detail && event.detail.section === "psych-tests") refreshClients();
  });
  window.addEventListener("clinical:client-selected", () => {
    if (mountedRoot && mountedRoot.isConnected) {
      renderClientState(mountedRoot);
      refreshClients();
    }
  });
  window.addEventListener("asesmen:counselor-session-expired", () => {
    if (mountedRoot && mountedRoot.isConnected) {
      const select = $("psych-tools-client-select", mountedRoot);
      if (select) select.disabled = true;
      renderClientState(mountedRoot);
    }
  });

  const observer = new MutationObserver(() => {
    if (!mountedRoot || !mountedRoot.isConnected) mount();
  });
  observer.observe(document.documentElement, { childList:true, subtree:true });
})();