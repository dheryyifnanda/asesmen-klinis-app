(() => {
  "use strict";
  const initDashboardLayout = () => {
    const panel = document.getElementById("clinician-report-panel");
    const main = document.getElementById("clinician-main-content");
    if (!panel || !main || panel.dataset.sectioned === "true") return;

    // Select stable semantic elements; do not depend on a brittle child count.
    const sessionTools = document.getElementById("clinician-session-access");
    const documentation = document.getElementById("clinician-documentation");
    const summary = document.getElementById("dashboard-summary-view");
    const adultRecord = document.getElementById("adult-record-panel");
    const affirmativeTools = document.getElementById("clinician-lgbtq-tools");
    const clientSummaryMenu = document.getElementById("client-summary-menu");
    const clientSummaryWorkspace = document.getElementById("client-summary-workspace");
    // Keep actual assessment results in Hasil Asesmen while moving documentation forms to their own menu.
    const assessmentResultsHost = document.createElement("div");
    assessmentResultsHost.id = "assessment-results-content";
    assessmentResultsHost.className = "space-y-4";
    documentation.prepend(assessmentResultsHost);
    const journalPanel = window.ClientJournaling ? window.ClientJournaling.createExaminerPanel() : null;
    if (!sessionTools || !documentation || !summary || !adultRecord) {
      console.error("Dashboard layout: required sections are missing.");
      return;
    }

    const reportHeader = document.getElementById("report-client-title")?.closest(".glass-panel");
    const alerts = document.getElementById("clinical-alerts");
    const validity = document.getElementById("response-validity-box");
    const governancePanel = document.getElementById("clinical-governance-panel");
    const scores = document.getElementById("score-cards-grid")?.parentElement;
    const recommendations = document.getElementById("intervention-recommendations")?.closest(".glass-panel");
    // Summary widgets are optional dashboard content. A missing widget must never
    // prevent the primary navigation and the other application modules from mounting.
    if (!reportHeader || !alerts || !scores || !recommendations) {
      console.warn("Dashboard layout: some summary widgets are unavailable; continuing with the remaining modules.");
    }

    const style = document.createElement("style");
    style.id = "dashboard-section-layout-style";
    style.textContent = `
      #clinician-report-panel { gap:1.35rem; padding-bottom:2rem; max-width:72rem; margin-inline:auto; }
      #dashboard-overview-dashboard { display:grid; gap:1rem; margin-bottom:1.25rem; }
      #dashboard-overview-dashboard .overview-stat { min-width:0; border:1px solid #e2eaf0; border-radius:1rem; background:linear-gradient(145deg,#fff,rgba(238,244,255,.72)); padding:1rem; box-shadow:0 6px 18px rgba(30,50,90,.045); }
      #dashboard-overview-dashboard .overview-stat strong { display:block; margin-top:.45rem; font-size:1.7rem; line-height:1.1; color:#172b4d; font-variant-numeric:tabular-nums; }
      #dashboard-overview-dashboard .overview-panel { min-width:0; border:1px solid #e2eaf0; border-radius:1.1rem; background:rgba(255,255,255,.92); padding:1rem; box-shadow:0 7px 22px rgba(30,50,90,.045); }
      #dashboard-overview-dashboard .overview-action { display:inline-flex; align-items:center; justify-content:center; min-height:2.6rem; border:1px solid #d8e3ef; border-radius:.75rem; padding:.55rem .85rem; background:#fff; color:#334155; font-size:.75rem; font-weight:700; }
      #dashboard-overview-dashboard .overview-action:hover { border-color:#8f14b8; background:#faf5ff; }
      #dashboard-overview-dashboard .overview-bar { min-width:0; border-radius:.45rem .45rem 0 0; background:linear-gradient(180deg,#6495ed,#8f14b8); }
      #dashboard-overview-dashboard .overview-client-row { display:flex; width:100%; align-items:center; justify-content:space-between; gap:.75rem; border:1px solid #e5ebf1; border-radius:.8rem; padding:.75rem; text-align:left; background:#fff; }
      #dashboard-overview-dashboard .overview-client-row:hover { border-color:#9b8bd7; background:#faf9ff; }
      @media(max-width:640px) { #dashboard-overview-dashboard .overview-stat { padding:.85rem; } #dashboard-overview-dashboard .overview-stat strong { font-size:1.45rem; } }

      #clinician-main-content { display:flex; flex-direction:column; gap:1rem; }
      #counselor-bottom-nav.dashboard-section-nav {
        display:grid !important; position:fixed !important; left:50% !important; right:auto !important; top:auto !important;
        bottom:calc(10px + env(safe-area-inset-bottom)) !important; transform:translateX(-50%) !important; z-index:9999 !important;
        grid-template-columns:repeat(5,minmax(0,1fr)) !important; align-items:center !important; gap:3px !important;
        width:min(480px,calc(100vw - 28px)) !important; min-height:56px !important; margin:0 !important; padding:5px 7px !important;
        background:rgba(255,255,255,.88) !important; border:1px solid rgba(139,116,220,.24) !important; border-radius:20px !important;
        box-shadow:0 9px 26px rgba(54,48,105,.16),inset 0 1px 0 rgba(255,255,255,.9) !important;
        -webkit-backdrop-filter:blur(20px) saturate(155%) !important; backdrop-filter:blur(20px) saturate(155%) !important;
      }
      #counselor-bottom-nav .dashboard-section-tab {
        position:relative !important; display:flex !important; flex-direction:column !important; align-items:center !important; justify-content:center !important;
        width:100% !important; min-width:0 !important; height:44px !important; min-height:44px !important; padding:2px 0 !important;
        overflow:visible !important; border:1px solid transparent !important; border-radius:14px !important; background:transparent !important;
        color:#64748b !important; font-size:1.1rem !important; line-height:1 !important; font-weight:700 !important;
        -webkit-tap-highlight-color:transparent; touch-action:manipulation; transition:color .18s ease,background .18s ease,transform .18s ease,box-shadow .18s ease !important;
      }
      #counselor-bottom-nav .dashboard-section-tab > span:first-child {
        display:grid !important; flex:none !important; width:28px !important; height:27px !important; place-items:center !important;
        color:inherit !important; font-size:1.15rem !important; line-height:1 !important; transform-origin:center;
      }
      #counselor-bottom-nav .dashboard-section-tab > span:last-child {
        display:block !important; position:static !important; width:100% !important; max-width:100% !important; padding:2px 1px 0 !important;
        border:0 !important; border-radius:0 !important; background:transparent !important; color:#000 !important; box-shadow:none !important;
        font-size:9px !important; font-weight:700 !important; line-height:1.1 !important; text-align:center !important;
        white-space:nowrap !important; overflow:hidden !important; text-overflow:ellipsis !important; pointer-events:none !important;
      }
      #counselor-bottom-nav .dashboard-section-tab:hover { background:rgba(139,116,220,.08) !important; }
      #counselor-bottom-nav .dashboard-section-tab:active { transform:scale(.94) !important; }
      #counselor-bottom-nav .dashboard-section-tab[aria-selected="true"] {
        color:#000 !important; background:linear-gradient(140deg,#e7efff 0%,#f2e5ff 100%) !important;
        border-color:rgba(255,255,255,.45) !important; box-shadow:0 5px 13px rgba(126,86,202,.24) !important;
      }
      #counselor-bottom-nav .dashboard-section-tab[aria-selected="true"] > span:first-child { color:#000 !important; }
      #counselor-bottom-nav .dashboard-section-tab.is-pop > span:first-child { animation:dashboardNavPop .42s cubic-bezier(.2,.85,.25,1.35); }
      #counselor-bottom-nav .dashboard-section-tab:focus-visible { outline:3px solid rgba(143,20,184,.28); outline-offset:2px; }
      @keyframes dashboardNavPop {
        0% { transform:scale(.72) translateY(2px); }
        48% { transform:scale(1.28) translateY(-3px); }
        72% { transform:scale(.92) translateY(0); }
        100% { transform:scale(1) translateY(0); }
      }
      .dashboard-section-content { padding-bottom:calc(6rem + env(safe-area-inset-bottom)); }
      .dashboard-section-panel { display:none; min-width:0; }
      .dashboard-section-panel.is-active { display:block; animation:dashboardFadeIn .2s ease-out; }
      .dashboard-section-panel > * + * { margin-top:1rem; }
      .dashboard-section-panel > .glass-panel, .dashboard-section-panel > section { min-width:0; }
      #clinician-report-panel .dashboard-section-panel .glass-panel { border:1px solid #e2eaf0; border-radius:1.15rem; box-shadow:0 8px 24px rgba(20,43,74,.055); }
      #clients-results-panel { background:#fff; }
      #clients-results-panel h3 { font-size:1rem; letter-spacing:-.015em; }
      #clients-results-list { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.7rem; }
      #clients-results-list button { position:relative; min-height:5.25rem; padding:1rem 2.5rem 1rem 1rem; border:1px solid #e1e9ef; border-radius:.9rem; background:linear-gradient(145deg,#fff,#f8fbfc); transition:border-color .18s ease,transform .18s ease,box-shadow .18s ease; }
      #clients-results-list button:after { content:"›"; position:absolute; right:1rem; top:50%; transform:translateY(-50%); color:#0f918b; font-size:1.5rem; }
      #clients-results-list button:hover { transform:translateY(-2px); border-color:#8bd2cb; box-shadow:0 8px 18px rgba(15,120,116,.08); }
      #client-result-detail { margin-top:1.1rem; padding-top:1.25rem; }
      #client-result-detail > section { border-color:#e3ebf0; border-radius:.9rem; }
      #client-result-detail pre { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:.72rem; }
      #client-result-detail button { min-height:2.9rem; box-shadow:0 6px 14px rgba(20,43,74,.12); }
      #clinician-report-panel input:not([type=checkbox]):not([type=radio]), #clinician-report-panel select, #clinician-report-panel textarea { border-radius:.75rem; }
      #clinician-report-panel button { transition:filter .15s ease,transform .15s ease,box-shadow .15s ease; }
      #clinician-report-panel button:active { transform:translateY(1px); }
      @keyframes dashboardFadeIn { from {opacity:.5;transform:translateY(5px)} to {opacity:1;transform:translateY(0)} }
      @media(max-width:640px) {
        #clinician-report-panel { gap:1rem; padding-inline:0; }
        #counselor-bottom-nav.dashboard-section-nav { width:calc(100vw - 24px) !important; bottom:calc(7px + env(safe-area-inset-bottom)) !important; min-height:54px !important; padding:4px 5px !important; gap:2px !important; }
        #counselor-bottom-nav .dashboard-section-tab { height:43px !important; min-height:43px !important; }
        #counselor-bottom-nav .dashboard-section-tab > span:first-child { width:26px !important; height:25px !important; font-size:1.08rem !important; }
        #counselor-bottom-nav .dashboard-section-tab > span:last-child { font-size:8px !important; }
        #clients-results-list { grid-template-columns:1fr; }
        #clients-results-panel { padding:1rem; }
      }
      /* Five-icon clinical navigation: icon-only, glassmorphism 72%, label appears on activation. */
      #counselor-bottom-nav.dashboard-section-nav {
        width:min(390px,calc(100vw - 32px)) !important; min-height:70px !important;
        padding:6px !important; gap:4px !important; border-radius:999px !important;
        background:rgba(255,255,255,.72) !important; border:1px solid rgba(255,255,255,.68) !important;
        box-shadow:0 14px 32px rgba(15,23,42,.14),inset 0 1px 0 rgba(255,255,255,.78) !important;
        -webkit-backdrop-filter:blur(15px) saturate(145%) !important; backdrop-filter:blur(15px) saturate(145%) !important;
      }
      #counselor-bottom-nav .dashboard-section-tab {
        height:54px !important; min-height:54px !important; border-radius:999px !important;
        color:#475569 !important; background:transparent !important;
      }
      #counselor-bottom-nav .dashboard-section-tab .dashboard-nav-icon {
        display:grid !important; width:28px !important; height:28px !important; place-items:center !important;
      }
      #counselor-bottom-nav .dashboard-section-tab .dashboard-nav-icon svg {
        display:block !important; width:24px !important; height:24px !important; overflow:visible;
      }
      #counselor-bottom-nav .dashboard-section-tab[aria-selected="true"] {
        color:#fff !important; background:linear-gradient(135deg,#6495ED 0%,#8B5CF6 65%,#8f14b8 100%) !important;
        box-shadow:0 6px 16px rgba(139,92,246,.32) !important; transform:translateY(-1px) !important;
      }
      #counselor-bottom-nav .dashboard-section-tab > span:last-child:not(:first-child) { display:none !important; }
      .dashboard-nav-label-popup {
        position:fixed; left:50%; bottom:calc(88px + env(safe-area-inset-bottom)); z-index:10000;
        transform:translateX(-50%); padding:6px 14px; border-radius:999px;
        color:#fff; background:linear-gradient(135deg,#8B5CF6 0%,#8f14b8 100%);
        border:1px solid rgba(255,255,255,.35); box-shadow:0 10px 24px rgba(143,20,184,.28);
        font:700 12px/1.2 ui-sans-serif,system-ui,sans-serif; white-space:nowrap; pointer-events:none;
      }
      .dashboard-nav-label-popup[hidden] { display:none !important; }
      @media(prefers-reduced-motion:reduce) { .dashboard-section-panel.is-active, .dashboard-section-tab, #clients-results-list button { animation:none; transition:none; } }
    `;
    if (!document.getElementById(style.id)) document.head.appendChild(style);

    // Kuesioner LGBTQ+/HIV tidak lagi menjadi card di dashboard Alat Test Psikologi.
    // Formulir tetap tersedia melalui link khusus; menu Hasil Asesmen memakai
    // mount resultsOnly di bawah dan tidak merender pertanyaan kuesioner.
    if (affirmativeTools) {
      affirmativeTools.hidden = true;
      affirmativeTools.setAttribute("aria-hidden", "true");
    }

    // Unified three-tab LGBTQ+ and HIV Awareness workspace.
    if (affirmativeTools && !affirmativeTools.querySelector("#lgbtq-hiv-awareness-menu-container")) {
      const legacyMount = affirmativeTools.querySelector("#lgbtq-affirmative-mount");
      const legacySummary = affirmativeTools.querySelector("#clinician-lgbtq-summary-box");
      if (legacyMount) legacyMount.classList.add("hidden");
      if (legacySummary) legacySummary.classList.add("hidden");
      const hubHost = document.createElement("div");
      hubHost.id = "lgbtq-hiv-awareness-menu-container";
      hubHost.className = "mt-4";
      affirmativeTools.prepend(hubHost);
      const mountAwarenessHub = (initialData) => {
        if (!window.LgbtqHivAwarenessHub) {
          hubHost.textContent = "Modul LGBTQ+ dan HIV Awareness belum termuat. Muat ulang halaman.";
          return;
        }
        state.lgbtqHivAwareness = initialData || state.lgbtqHivAwareness || window.LgbtqHivAwarenessHub.getDefaultHubState();
        window.LgbtqHivAwarenessHub.mountHub("lgbtq-hiv-awareness-menu-container", state.lgbtqHivAwareness, async (updatedHub) => {
          state.lgbtqHivAwareness = updatedHub;
          const saved = await pushClientProgressToServer({ completed: false, lgbtqHivAwareness: updatedHub });
          if (!saved) throw new Error("Data belum tersimpan ke ASESMEN_KV. Pastikan klien dan sesi yang sesuai telah dipilih.");
          state.lgbtqHivAwareness = saved.lgbtqHivAwareness || updatedHub;
        }, { clientId: state.clientId, getAffirmativeData: () => state.lgbtqAffirmative || {}, getClientName: () => state.meta.clientName || "", onAffirmativeSave: async (updated) => { state.lgbtqAffirmative = updated; const saved = await pushClientProgressToServer({ completed: false, lgbtqAffirmative: updated }); if (!saved) throw new Error(state.lastClientSaveError || "Jawaban LGBTQ+ dan HIV Awareness belum tersimpan."); state.lgbtqAffirmative = saved.lgbtqAffirmative || updated; } });
      };
      window.refreshLgbtqHivAwarenessHub = (initialData) => {
        try { mountAwarenessHub(initialData); }
        catch (error) {
          console.error("LGBTQ+/HIV Awareness module failed to mount; dashboard navigation remains available:", error);
          hubHost.textContent = "Modul LGBTQ+ dan HIV Awareness gagal dimuat. Modul dashboard lainnya tetap dapat digunakan.";
        }
      };
      window.refreshLgbtqHivAwarenessHub(state.lgbtqHivAwareness);
      let resultsHost = document.getElementById("clinician-lgbtq-results");
      if (!resultsHost) {
        resultsHost = document.createElement("section");
        resultsHost.id = "clinician-lgbtq-results";
        resultsHost.className = "glass-panel rounded-2xl p-4 sm:p-5 space-y-3";
        resultsHost.innerHTML = '<div class="border-b border-slate-200 pb-3"><span class="text-xs font-bold uppercase tracking-wider text-violet-700">HASIL ASESMEN</span><h3 class="mt-1 text-base font-bold text-slate-900">Hasil Asesmen Klaster Penelitian HIV, IMS & Sikap Sosial</h3><p class="mt-1 text-xs text-slate-600">Hasil penelitian HIV, IMS, dan sikap sosial untuk tinjauan konselor. Formulir kuesioner tidak ditampilkan di bagian ini.</p></div><div id="clinician-lgbtq-results-content"></div>';
        assessmentResultsHost.appendChild(resultsHost);
      }
      const mountLgbtqResultsOnly = (initialData) => {
        if (!window.LgbtqHivAwarenessHub) return;
        window.LgbtqHivAwarenessHub.mountHub("clinician-lgbtq-results-content", initialData || state.lgbtqHivAwareness || window.LgbtqHivAwarenessHub.getDefaultHubState(), async (updatedHub) => {
          state.lgbtqHivAwareness = updatedHub;
          const saved = await pushClientProgressToServer({completed:false,lgbtqHivAwareness:updatedHub});
          if (!saved) throw new Error("Catatan hasil asesmen belum tersimpan.");
          state.lgbtqHivAwareness = saved.lgbtqHivAwareness || updatedHub;
        }, {clientId:state.clientId,getAffirmativeData:()=>state.lgbtqAffirmative||{},getClientName:()=>state.meta.clientName||"",initialTab:"results",resultsOnly:true});
      };
      window.refreshLgbtqHivResultsOnly = mountLgbtqResultsOnly;
      mountLgbtqResultsOnly(state.lgbtqHivAwareness);
      window.addEventListener("clinical:client-selected", (event) => {
        const record = state.serverRecord || {};
        window.refreshLgbtqHivAwarenessHub(record.lgbtqHivAwareness || window.LgbtqHivAwarenessHub.getDefaultHubState());
        if (window.refreshLgbtqHivResultsOnly) window.refreshLgbtqHivResultsOnly(record.lgbtqHivAwareness || window.LgbtqHivAwarenessHub.getDefaultHubState());
      });
      hubHost.addEventListener("click", async (event) => {
        const toRecord = event.target.closest("#btn-affirmative-to-record");
        if (toRecord) {
          const tab = nav.querySelector('[data-section="adult-record"]');
          if (tab) tab.click();
          const heading = document.querySelector("#adult-record-panel h3");
          if (heading) heading.textContent = "Rekam Klinis — " + (state.meta.clientName || "Klien");
          return;
        }
        const deleteClient = event.target.closest("#btn-affirmative-delete-client");
        if (deleteClient) {
          if (!state.clientId || !window.confirm("Hapus permanen seluruh data klien dan dokumen terkait? Tindakan ini tidak dapat dibatalkan.")) return;
          deleteClient.disabled = true;
          try {
            const response = await fetch("/api/client?clientId=" + encodeURIComponent(state.clientId), { method:"DELETE", headers:{Authorization:"Bearer "+state.counselorToken} });
            const payload = await response.json();
            if (!response.ok || !payload.ok) throw new Error(payload.message || "Data klien gagal dihapus.");
            state.clientId=""; state.serverRecord=null; state.lgbtqHivAwareness=window.LgbtqHivAwarenessHub.getDefaultHubState();
            state.meta.clientName=""; state.meta.normalizedClientName="";
            if (window.refreshLgbtqHivAwarenessHub) window.refreshLgbtqHivAwarenessHub(state.lgbtqHivAwareness);
            if (typeof renderClinicianReport === "function") renderClinicianReport();
            await loadSubmittedClients();
            const status=document.getElementById("clients-results-status"); if(status)status.textContent="Data klien berhasil dihapus.";
          } catch(error) {
            window.alert(error.message || "Gagal menghapus klien.");
            deleteClient.disabled=false;
          }
          return;
        }
        const button = event.target.closest("#btn-affirmative-ai-analysis");
        if (!button) return;
        const status = hubHost.querySelector("#affirmative-ai-status");
        const result = hubHost.querySelector("#affirmative-ai-result");
        const consent = hubHost.querySelector("#affirmative-ai-consent");
        if (!consent || !consent.checked) { if(status)status.textContent="Konfirmasi persetujuan AI klien wajib dilakukan."; return; }
        if (!state.counselorToken || !state.clientId) { if(status)status.textContent="Pilih klien terlebih dahulu."; return; }
        button.disabled=true; if(status)status.textContent="Menyusun draf analisis…";
        try {
          const response=await fetch("/api/ai-clinical-assistant",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+state.counselorToken},body:JSON.stringify({action:"generate",clientId:state.clientId,sessionKey:"affirmative",instrumentContext:[{id:"LGBTQ-AFFIRMATIVE",title:"Kuisioner LGBTQ+ dan HIV Awareness",items:[{question:"Jawaban afirmatif dan skoring tersimpan",response:JSON.stringify(state.lgbtqAffirmative||{})}]},{id:"HIV-IMS-SOCIAL-RESEARCH",title:"Penelitian HIV, IMS, dan Sikap Sosial",items:[{question:"Demografi dan 30 jawaban penelitian beserta skoring",response:JSON.stringify(state.lgbtqHivAwareness||{})}]}]})});
          const payload=await response.json(); if(!response.ok||!payload.ok)throw new Error(payload.message||"Analisis AI tidak tersedia.");
          if(result){const draftText=typeof payload.draft==="string"?payload.draft:(payload.draft&&payload.draft.content)||JSON.stringify(payload.draft||{},null,2);result.value=draftText;result.classList.remove("hidden");const editor=hubHost.querySelector("#affirmative-counselor-conclusion");if(editor)editor.value=draftText;state.lgbtqHivAwareness=state.lgbtqHivAwareness||window.LgbtqHivAwarenessHub.getDefaultHubState();state.lgbtqHivAwareness.counselorConclusionDraft=draftText;}
          if(status)status.textContent="Analisis tersimpan. Tinjau fakta, konteks, dan batasan sebelum digunakan.";
        } catch(error) { if(status)status.textContent=error.message||"Analisis AI gagal."; }
        finally { button.disabled=false; }
      });
    }
    const nav = document.createElement("nav");
    nav.className = "dashboard-section-nav no-print";
    nav.id = "counselor-bottom-nav";
    nav.setAttribute("aria-label","Navigasi utama aplikasi");
    const navPopup=document.createElement("div");
    navPopup.className="dashboard-nav-label-popup";
    navPopup.id="dashboard-nav-label-popup";
    navPopup.setAttribute("role","status");
    navPopup.setAttribute("aria-live","polite");
    navPopup.hidden=true;
    document.body.appendChild(navPopup);
    let navPopupTimer=null;

    const content = document.createElement("div");
    content.className = "dashboard-section-content";
    const sections = [
      {id:"overview",label:"Ringkasan",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="10" rx="2"/><rect x="13" y="3" width="8" height="6" rx="2"/><rect x="13" y="11" width="8" height="10" rx="2"/><rect x="3" y="15" width="8" height="6" rx="2"/><path d="M5 5h3M5 7h2"/></svg>',nodes:[summary]},
      {id:"psych-tests",label:"Alat Test Psikologi",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="17" rx="2.5"/><path d="M9 4.5V3.8A1.8 1.8 0 0 1 10.8 2h2.4A1.8 1.8 0 0 1 15 3.8v.7"/><path d="M12 8v8M7.5 9.5c0 2.1 1.9 3.7 4.5 3.7s4.5-1.6 4.5-3.7M9.5 18h5"/></svg>',nodes:[sessionTools,journalPanel]},
      {id:"documentation",label:"Hasil Asesmen",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/><path d="m7.5 16 2.3-2.3 2 1.8 4.7-4.2"/><path d="M7.5 18.5h9"/></svg>',nodes:[assessmentResultsHost]},
      {id:"worksheets",label:"Lembar Kerja Ringkasan",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3.5A1.5 1.5 0 0 1 10.5 2h3A1.5 1.5 0 0 1 15 3.5V4"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4"/></svg>',nodes:[clientSummaryMenu,clientSummaryWorkspace,documentation]},
      {id:"adult-record",label:"Rekam Klien",icon:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M12 7.5v7M8.5 11h7"/><path d="M8 17.5h8"/></svg>',nodes:[adultRecord]}
    ];
    sections.forEach((section,index) => {
      const button=document.createElement("button");
      button.type="button"; button.className="dashboard-section-tab";
      button.dataset.section=section.id; button.setAttribute("role","tab");
      button.setAttribute("aria-controls","dashboard-section-"+section.id);
      button.setAttribute("aria-selected",index===0?"true":"false");
      button.setAttribute("aria-label",section.label); button.title=section.label;
      button.innerHTML='<span class="dashboard-nav-icon" aria-hidden="true">'+section.icon+'</span>';
      nav.appendChild(button);

      const page=document.createElement("section");
      page.className="dashboard-section-panel"+(index===0?" is-active":"");
      page.id="dashboard-section-"+section.id;
      page.setAttribute("role","tabpanel");
      page.setAttribute("aria-label",section.label);
      section.nodes.forEach(node=>{if(node)page.appendChild(node);});
      content.appendChild(page);
    });

    // Jurnaling is mounted only after its DOM node is attached to the live document.
    // Its examiner adapter resolves controls by document.getElementById().
    const resultsPanel=document.createElement("section");
    resultsPanel.id="clients-results-panel";
    resultsPanel.className="space-y-3"; // Visible client list and per-session psychological assessment results.
    resultsPanel.innerHTML='<div class="border-b border-slate-200 pb-3"><h3 class="text-base font-bold text-slate-900">Klien & Hasil Asesmen</h3><p class="mt-1 text-xs text-slate-600">Daftar klien yang telah mengirim jawaban kuesioner.</p></div><div class="flex items-center justify-between gap-2"><p id="clients-results-status" class="text-xs text-slate-500" role="status">Daftar klien belum dimuat.</p><button id="btn-refresh-client-results" type="button" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold">Muat ulang</button></div><div id="clients-results-list" class="space-y-2"></div><div id="client-result-detail" class="hidden space-y-3 border-t border-slate-200 pt-4"></div>';
    assessmentResultsHost.appendChild(resultsPanel);

    // Hasil Alat Test Psikologi memakai daftar klien dan detail sesi yang dimuat dari /api/clients dan /api/client-session.
    const researchResultsHost = document.getElementById("clinician-lgbtq-results");
    const resultSubnav = document.createElement("nav");
    resultSubnav.id = "assessment-results-subnav";
    resultSubnav.className = "grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4";
    resultSubnav.setAttribute("aria-label", "Submenu Hasil Asesmen");
    resultSubnav.innerHTML =
      '<button type="button" class="assessment-results-subtab is-active" data-results-tab="psychological" aria-pressed="true">1. Hasil Alat Test Psikologi</button>' +
      '<button type="button" class="assessment-results-subtab" data-results-tab="research" aria-pressed="false">2. Hasil Asesmen Klaster Penelitian HIV, IMS &amp; Sikap Sosial</button>';
    const psychResultsPanel = document.createElement("section");
    psychResultsPanel.id = "assessment-results-psychological";
    psychResultsPanel.className = "assessment-results-subpanel is-active space-y-4";
    const researchResultsPanel = document.createElement("section");
    researchResultsPanel.id = "assessment-results-research";
    researchResultsPanel.className = "assessment-results-subpanel space-y-4";
    psychResultsPanel.appendChild(resultsPanel);
    if (researchResultsHost) researchResultsPanel.appendChild(researchResultsHost);
    assessmentResultsHost.prepend(resultSubnav);
    assessmentResultsHost.append(psychResultsPanel, researchResultsPanel);
    const resultsSubnavStyle = document.createElement("style");
    resultsSubnavStyle.id = "assessment-results-subnav-style";
    resultsSubnavStyle.textContent =
      '#assessment-results-subnav .assessment-results-subtab{min-height:48px;padding:12px 14px;border:1px solid #dbe4ef;border-radius:14px;background:rgba(255,255,255,.88);color:#334155;text-align:left;font-size:12px;font-weight:800;line-height:1.45;}' +
      '#assessment-results-subnav .assessment-results-subtab.is-active{border-color:#8b5cf6;background:linear-gradient(135deg,#eef4ff,#f4eaff);color:#312e81;box-shadow:0 5px 16px rgba(100,90,180,.12);}' +
      '.assessment-results-subpanel{display:none;min-width:0}.assessment-results-subpanel.is-active{display:block;animation:dashboardFadeIn .18s ease-out}';
    if (!document.getElementById(resultsSubnavStyle.id)) document.head.appendChild(resultsSubnavStyle);
    psychResultsPanel.hidden = false;
    researchResultsPanel.hidden = true;
    resultSubnav.addEventListener("click", event => {
      const button = event.target.closest("[data-results-tab]");
      if (!button) return;
      const selected = button.dataset.resultsTab;
      const showPsychological = selected === "psychological";
      psychResultsPanel.hidden = !showPsychological;
      researchResultsPanel.hidden = showPsychological;
      resultSubnav.querySelectorAll("[data-results-tab]").forEach(tab => {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-pressed", active ? "true" : "false");
      });
      psychResultsPanel.classList.toggle("is-active", showPsychological);
      researchResultsPanel.classList.toggle("is-active", !showPsychological);
      if (showPsychological && typeof window.refreshSubmittedClients === "function") {
        window.refreshSubmittedClients();
      }
    });
    resultSubnav.dataset.resultsBound = "true";

    // Professional Clinical Dashboard: metrics are populated only from authenticated API records.
    const overviewDashboard=document.createElement("section");
    overviewDashboard.id="dashboard-overview-dashboard";
    overviewDashboard.setAttribute("aria-label","Ringkasan praktik konseling");
    overviewDashboard.innerHTML=
      '<section class="rounded-2xl overflow-hidden p-5 sm:p-6 text-slate-950" style="background:linear-gradient(120deg,#f5f8ff 0%,#e8efff 52%,#f5eaff 100%);border:1px solid rgba(100,149,237,.22)">' +
        '<div class="flex flex-wrap items-start justify-between gap-3"><div><p class="text-xs font-bold uppercase tracking-widest text-black">Professional Clinical Dashboard</p><h2 class="mt-1 text-xl sm:text-2xl font-bold text-black">Ringkasan Praktik Konseling</h2><p class="mt-1 text-xs sm:text-sm text-black">Pusat kendali aktivitas, asesmen, dan tindak lanjut klinis.</p></div><button id="btn-refresh-overview" type="button" class="rounded-xl border border-slate-400/60 bg-white/80 px-3 py-2 text-xs font-bold text-black shadow-sm">↻ Perbarui data</button></div>' +
        '<p id="overview-last-updated" class="mt-4 text-[11px] text-black" role="status">Menunggu data dashboard…</p>' +
      '</section>' +
      '<section class="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3" aria-label="Statistik utama">' +
        '<article class="overview-stat"><span class="text-xs font-semibold text-slate-500">Klien dengan asesmen</span><strong id="overview-total-clients">—</strong><span class="text-[11px] text-slate-500">Data klien tersimpan</span></article>' +
        '<article class="overview-stat"><span class="text-xs font-semibold text-slate-500">Sesi terkirim</span><strong id="overview-total-sessions">—</strong><span class="text-[11px] text-slate-500">Seluruh sesi tersimpan</span></article>' +
        '<article class="overview-stat"><span class="text-xs font-semibold text-slate-500">Sesi selesai</span><strong id="overview-completed-sessions">—</strong><span class="text-[11px] text-slate-500">Status selesai dari server</span></article>' +
        '<article class="overview-stat"><span class="text-xs font-semibold text-slate-500">Sesi perlu dilengkapi</span><strong id="overview-pending-sessions">—</strong><span class="text-[11px] text-slate-500">Draft / belum lengkap</span></article>' +
      '</section>' +
      '<section class="grid grid-cols-1 lg:grid-cols-5 gap-3">' +
        '<article class="overview-panel lg:col-span-3 space-y-3"><div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="text-sm font-bold text-slate-900">Prioritas tindak lanjut</h3><p class="text-xs text-slate-500">Klien dengan sesi tersimpan yang belum berstatus selesai.</p></div><span id="overview-priority-count" class="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">—</span></div><div id="overview-priority-list" class="space-y-2"><p class="text-xs text-slate-500">Data belum dimuat.</p></div></article>' +
        '<article class="overview-panel lg:col-span-2 space-y-3"><h3 class="text-sm font-bold text-slate-900">Akses cepat</h3><p class="text-xs text-slate-500">Buka area kerja tanpa mencari melalui navigasi.</p><div class="flex flex-wrap gap-2"><button type="button" class="overview-action" data-overview-section="psych-tests">Alat Test Psikologi</button><button type="button" class="overview-action" data-overview-section="affirmative">LGBTQ+ & HIV Awareness</button><button type="button" class="overview-action" data-overview-section="documentation">Hasil Asesmen</button><button type="button" class="overview-action" data-overview-section="adult-record">Rekam Klinis</button></div><div class="rounded-xl bg-blue-50/70 p-3"><p class="text-xs font-bold text-slate-800">Agenda konseling</p><p class="mt-1 text-xs text-slate-600">Modul kalender/jadwal janji temu belum tersedia. Daftar prioritas di samping menggunakan status sesi aktual, bukan jadwal yang diasumsikan.</p></div><div class="rounded-xl bg-violet-50/70 p-3"><p class="text-xs font-bold text-slate-800">Kuesioner LGBTQ+ dan HIV Awareness</p><p class="mt-1 text-xs text-slate-600"><strong id="overview-awareness-count">—</strong> klien memiliki data dengan persetujuan pada modul Awareness.</p></div></article>' +
      '</section>' +
      '<section class="grid grid-cols-1 lg:grid-cols-2 gap-3">' +
        '<article class="overview-panel space-y-3"><div><h3 class="text-sm font-bold text-slate-900">Aktivitas terbaru</h3><p class="text-xs text-slate-500">Klien diurutkan berdasarkan waktu pengiriman asesmen terakhir.</p></div><label class="block"><span class="sr-only">Cari klien</span><input id="overview-client-search" type="search" placeholder="Cari nama atau ID klien…" class="glass-input w-full rounded-xl px-3 py-2.5 text-xs"></label><div id="overview-recent-list" class="space-y-2"><p class="text-xs text-slate-500">Data belum dimuat.</p></div></article>' +
        '<article class="overview-panel space-y-3"><div><h3 class="text-sm font-bold text-slate-900">Tren aktivitas</h3><p class="text-xs text-slate-500">Jumlah klien berdasarkan bulan pengiriman asesmen terakhir.</p></div><div id="overview-activity-chart" class="flex h-36 items-end gap-2 border-b border-slate-200 pb-1"><p class="text-xs text-slate-500">Data belum dimuat.</p></div><p class="text-[11px] text-slate-500">Grafik ini menunjukkan aktivitas pengiriman terakhir per klien, bukan jumlah seluruh sesi bulanan.</p></article>' +
      '</section>';
    content.querySelector("#dashboard-section-overview").prepend(overviewDashboard);

    let overviewClientsCache=[];
    function formatOverviewDate(value) {
      if(!value)return "Waktu belum tersedia";
      const date=new Date(value);
      return Number.isNaN(date.getTime())?"Waktu belum tersedia":date.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"});
    }
    function renderOverviewDashboard(clients) {
      overviewClientsCache=Array.isArray(clients)?clients.slice():[];
      const totalSessions=overviewClientsCache.reduce((sum,item)=>sum+Number(item.sessionCount||((item.sessions||[]).length)||0),0);
      const completedSessions=overviewClientsCache.reduce((sum,item)=>sum+Number(item.completedSessionCount||((item.completedSessions||[]).length)||0),0);
      const pendingSessions=overviewClientsCache.reduce((sum,item)=>sum+Number(item.pendingSessionCount||Math.max(0,(item.sessions||[]).length-(item.completedSessions||[]).length)),0);
      const awarenessCount=overviewClientsCache.filter(item=>item.hasAwarenessHub===true).length;
      const setText=(id,value)=>{const node=document.getElementById(id);if(node)node.textContent=String(value);};
      setText("overview-total-clients",overviewClientsCache.length);
      setText("overview-total-sessions",totalSessions);
      setText("overview-completed-sessions",completedSessions);
      setText("overview-pending-sessions",pendingSessions);
      setText("overview-awareness-count",awarenessCount);
      const updated=document.getElementById("overview-last-updated");
      if(updated)updated.textContent="Data diperbarui "+new Date().toLocaleString("id-ID")+" • Sumber: daftar klien tersimpan";
      const priority=overviewClientsCache.filter(item=>Number(item.pendingSessionCount||Math.max(0,(item.sessions||[]).length-(item.completedSessions||[]).length))>0);
      setText("overview-priority-count",priority.length+" klien");
      const priorityHost=document.getElementById("overview-priority-list");
      if(priorityHost){
        priorityHost.replaceChildren();
        if(!priority.length){const empty=document.createElement("p");empty.className="text-xs text-emerald-700";empty.textContent="Tidak ada sesi draft/belum lengkap pada data yang dimuat.";priorityHost.appendChild(empty);}
        priority.slice(0,5).forEach(item=>{
          const row=document.createElement("button");row.type="button";row.className="overview-client-row";row.dataset.overviewClient=item.clientId;
          const left=document.createElement("span");left.className="min-w-0";
          const name=document.createElement("span");name.className="block truncate text-xs font-bold text-slate-800";name.textContent=item.clientName||"Klien";
          const meta=document.createElement("span");meta.className="mt-1 block text-[11px] text-slate-500";meta.textContent=(item.clientId||"")+" • "+(item.pendingSessionCount||0)+" sesi belum lengkap";
          left.append(name,meta);
          const badge=document.createElement("span");badge.className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800";badge.textContent="Tinjau";
          row.append(left,badge);priorityHost.appendChild(row);
        });
      }
      const search=document.getElementById("overview-client-search");
      const query=String(search&&search.value||"").trim().toLowerCase();
      const recentHost=document.getElementById("overview-recent-list");
      if(recentHost){
        recentHost.replaceChildren();
        const filtered=overviewClientsCache.filter(item=>(String(item.clientName||"")+" "+String(item.clientId||"")).toLowerCase().includes(query)).slice(0,6);
        if(!filtered.length){const empty=document.createElement("p");empty.className="text-xs text-slate-500";empty.textContent=query?"Tidak ada klien yang cocok.":"Belum ada aktivitas asesmen.";recentHost.appendChild(empty);}
        filtered.forEach(item=>{
          const row=document.createElement("button");row.type="button";row.className="overview-client-row";row.dataset.overviewClient=item.clientId;
          const left=document.createElement("span");left.className="min-w-0";
          const name=document.createElement("span");name.className="block truncate text-xs font-bold text-slate-800";name.textContent=item.clientName||"Klien";
          const meta=document.createElement("span");meta.className="mt-1 block text-[11px] text-slate-500";meta.textContent=(item.clientId||"")+" • "+(item.sessions||[]).length+" sesi • "+formatOverviewDate(item.latestSubmissionAt);
          left.append(name,meta);
          const status=document.createElement("span");status.className="shrink-0 text-[10px] font-semibold text-slate-500";status.textContent=(item.completedSessions||[]).length+" selesai";
          row.append(left,status);recentHost.appendChild(row);
        });
      }
      const chart=document.getElementById("overview-activity-chart");
      if(chart){
        chart.replaceChildren();
        const now=new Date();
        const months=[];
        for(let offset=5;offset>=0;offset--){const date=new Date(now.getFullYear(),now.getMonth()-offset,1);months.push({year:date.getFullYear(),month:date.getMonth(),label:date.toLocaleDateString("id-ID",{month:"short"}) ,count:0});}
        overviewClientsCache.forEach(item=>{const date=new Date(item.latestSubmissionAt||"");if(Number.isNaN(date.getTime()))return;const month=months.find(m=>m.year===date.getFullYear()&&m.month===date.getMonth());if(month)month.count++;});
        const max=Math.max(1,...months.map(m=>m.count));
        months.forEach(month=>{
          const col=document.createElement("div");col.className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1";
          const value=document.createElement("span");value.className="text-[10px] font-semibold text-slate-600";value.textContent=month.count;
          const bar=document.createElement("div");bar.className="overview-bar w-full";bar.style.height=Math.max(4,Math.round(month.count/max*82))+"%";bar.title=month.count+" klien";
          const label=document.createElement("span");label.className="text-[10px] text-slate-500";label.textContent=month.label;
          col.append(value,bar,label);chart.appendChild(col);
        });
      }
    }
    overviewDashboard.addEventListener("click",event=>{
      const shortcut=event.target.closest("[data-overview-section]");
      if(shortcut){const target=nav.querySelector('[data-section="'+shortcut.dataset.overviewSection+'"]');if(target)target.click();return;}
      const clientButton=event.target.closest("[data-overview-client]");
      if(clientButton){const client=overviewClientsCache.find(item=>item.clientId===clientButton.dataset.overviewClient);if(client){const tab=nav.querySelector('[data-section="documentation"]');if(tab)tab.click();window.dispatchEvent(new CustomEvent("clinical:open-client",{detail:{clientId:client.clientId}}));} }
    });
    overviewDashboard.querySelector("#overview-client-search")?.addEventListener("input",()=>renderOverviewDashboard(overviewClientsCache));
    overviewDashboard.querySelector("#btn-refresh-overview")?.addEventListener("click",()=>loadSubmittedClients());


    nav.id = "counselor-bottom-nav";
    nav.classList.add("no-print");
    main.replaceChildren(content);
    panel.appendChild(nav);

    // Mount the examiner journal after attachment. Mounting it while detached throws
    // because client-journaling.js resolves its controls through document.getElementById().
    if (journalPanel && window.ClientJournaling && !journalPanel.dataset.examinerMounted) {
      try {
        window.ClientJournaling.mountExaminer(journalPanel);
        journalPanel.dataset.examinerMounted = "true";
      } catch (error) {
        console.error("Jurnaling Klien gagal dimuat; menu dashboard lainnya tetap tersedia:", error);
        const journalStatus = journalPanel.querySelector("#j30-status");
        if (journalStatus) journalStatus.textContent = "Panel Jurnaling belum dapat dimuat. Muat ulang halaman untuk mencoba kembali.";
      }
    }
    const clinicianView=document.getElementById("view-clinician");
    const authBox=document.getElementById("clinician-auth-box");
    let overviewInitialLoadStarted=false;
    const syncNavVisibility=()=>{
      const authenticated=Boolean(typeof state!=="undefined" && state.counselorToken && state.clinicianUnlocked);
      const dashboardVisible=Boolean(clinicianView && !clinicianView.classList.contains("hidden") &&
        panel && !panel.classList.contains("hidden") && authBox && authBox.classList.contains("hidden"));
      document.body.classList.toggle("counselor-dashboard-active",authenticated && dashboardVisible);
      if(authenticated && dashboardVisible && !overviewInitialLoadStarted){overviewInitialLoadStarted=true;loadSubmittedClients();}
    };
    syncNavVisibility();
    const navVisibilityObserver=new MutationObserver(syncNavVisibility);
    if(panel)navVisibilityObserver.observe(panel,{attributes:true,attributeFilter:["class"]});
    if(authBox)navVisibilityObserver.observe(authBox,{attributes:true,attributeFilter:["class"]});
    if(clinicianView)navVisibilityObserver.observe(clinicianView,{attributes:true,attributeFilter:["class"]});
    window.refreshCounselorNavVisibility=syncNavVisibility;
    panel.dataset.sectioned="true";

    async function loadSubmittedClients() {
      const status=document.getElementById("clients-results-status");
      const host=document.getElementById("clients-results-list");
      if(!status||!host)return;
      if(!state.counselorToken){status.textContent="Silakan login kembali untuk melihat data klien.";return;}
      status.textContent="Memuat daftar klien…";
      try {
        const response=await fetch("/api/clients",{headers:{Authorization:"Bearer "+state.counselorToken}});
        const data=await response.json();
        if(!response.ok||!data.ok)throw new Error(data.message||"Gagal memuat daftar klien.");
        host.replaceChildren();
        if(!Array.isArray(data.clients)||!data.clients.length){status.textContent="Belum ada klien yang mengirim jawaban kuesioner.";renderOverviewDashboard([]);return;}
        status.textContent=data.clients.length+" klien telah mengirim jawaban.";
        renderOverviewDashboard(data.clients);
        data.clients.forEach(client=>{
          const row=document.createElement("div");row.className="flex items-stretch gap-2";
          const button=document.createElement("button");button.type="button";
          button.className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500";
          const name=document.createElement("div");name.className="font-bold text-sm text-slate-900";name.textContent=client.clientName||"Klien";
          const meta=document.createElement("div");meta.className="mt-1 text-xs text-slate-600";
          const resultSessions=(client.sessions||[]).filter(x=>["sesi1","sesi2","sesi3"].includes(x));
          meta.textContent=(client.clientId||"")+" • "+(resultSessions.length?resultSessions.map(x=>x.toUpperCase()).join(", "):"Belum ada kuesioner Sesi 1–3")+" • "+(client.journalEntries?"Jurnal "+client.journalEntries+"/30 • ":"")+"Terakhir: "+String(resultSessions.includes(client.latestSession)?client.latestSession:(resultSessions[resultSessions.length-1]||"—")).toUpperCase();
          button.append(name,meta);button.addEventListener("click",()=>showClientResult(client));
          const remove=document.createElement("button");remove.type="button";remove.className="shrink-0 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50";remove.textContent="Hapus";remove.setAttribute("aria-label","Hapus klien "+client.clientId);
          remove.addEventListener("click",async(event)=>{
            event.preventDefault();event.stopPropagation();
            if(!window.confirm("Hapus permanen seluruh data klien "+client.clientId+", termasuk jawaban, hasil asesmen, dan rekam klinis? Tindakan ini tidak dapat dibatalkan."))return;
            remove.disabled=true;remove.textContent="Menghapus…";
            try{
              const deletion=await fetch("/api/client?clientId="+encodeURIComponent(client.clientId),{method:"DELETE",headers:{Authorization:"Bearer "+state.counselorToken,Accept:"application/json"}});
              const result=await deletion.json().catch(()=>({}));
              if(!deletion.ok||!result.ok)throw new Error(result.message||"Penghapusan klien gagal.");
              const detail=document.getElementById("client-result-detail");if(detail)detail.replaceChildren();
              if(state.clientId===client.clientId){state.clientId="";state.serverRecord=null;state.meta.clientName="";state.meta.normalizedClientName="";}
              window.dispatchEvent(new CustomEvent("clinical:client-deleted",{detail:{clientId:client.clientId}}));
              await loadSubmittedClients();
              const status=document.getElementById("clients-results-status");if(status)status.textContent="Klien berhasil dihapus.";
            }catch(error){remove.disabled=false;remove.textContent="Hapus";status.textContent=error.message||"Penghapusan gagal; data tetap tersimpan.";}
          });
          row.append(button,remove);host.appendChild(row);
        });
      } catch(error){status.textContent=error.message||"Gagal memuat daftar klien.";}
    }

    async function showClientResult(client) {
      const detail=document.getElementById("client-result-detail");
      detail.classList.remove("hidden");detail.replaceChildren();
      const heading=document.createElement("h4");heading.className="font-bold text-sm text-slate-900";
      heading.textContent="Hasil asesmen — "+(client.clientName||"Klien");detail.appendChild(heading);
      const clientIdLine=document.createElement("p");clientIdLine.className="text-xs font-semibold text-slate-600";clientIdLine.textContent="ID Klien: "+String(client.clientId||"—");detail.appendChild(clientIdLine);
      try {
        const response=await fetch("/api/client-session?clientId="+encodeURIComponent(client.clientId),{headers:{Authorization:"Bearer "+state.counselorToken}});
        const payload=await response.json();
        if(!response.ok||!payload.ok)throw new Error(payload.message||"Hasil tidak dapat dimuat.");
        const record=payload.record||{};
        const resultSessionKeys=["sesi1","sesi2","sesi3"].filter(key=>record.submissions&&record.submissions[key]&&record.submissions[key].answers);
        const summaryPayload = await fetch("/api/client-psychological-summary?clientId="+encodeURIComponent(client.clientId), {
          headers:{Authorization:"Bearer "+state.counselorToken,Accept:"application/json"}, cache:"no-store"
        }).then(async response => {
          const data=await response.json().catch(()=>({}));
          return response.ok&&data.ok ? (data.client_summary||{}) : {};
        }).catch(()=>({}));
        const summaryForm=summaryPayload.clinical_formulation_client_view||{};
        const summaryProgress=summaryPayload.progress_tracking||{};
        const summaryPlan=summaryPayload.action_plan||{};
        const reportSnapshots={};
        await Promise.all(resultSessionKeys.map(async sessionKey=>{
          try {
            const response=await fetch("/api/report?clientId="+encodeURIComponent(client.clientId)+"&sessionKey="+encodeURIComponent(sessionKey), {
              headers:{Authorization:"Bearer "+state.counselorToken,Accept:"application/json"}, cache:"no-store"
            });
            const payload=await response.json().catch(()=>({}));
            if(response.ok&&payload.ok) reportSnapshots[sessionKey]=payload.record||{};
          } catch(error) { console.warn("Revisi hasil asesmen tidak dapat dimuat untuk "+sessionKey,error); }
        }));
        const availableByDate=resultSessionKeys.slice().sort((a,b)=>String(record.submissions[a].savedAt||"").localeCompare(String(record.submissions[b].savedAt||"")));
        const activeSession=availableByDate[availableByDate.length-1]||"sesi1";
        state.clientId=client.clientId; state.serverRecord=record; state.timingByInstrument=record.timingByInstrument&&typeof record.timingByInstrument==="object"?record.timingByInstrument:{}; state.meta.clientName=client.clientName||""; state.meta.normalizedClientName=String(client.clientName||"").trim().toLowerCase().replace(/\s+/g," ");
        if(window.LgbtqAffirmativeModule)state.lgbtqAffirmative=window.LgbtqAffirmativeModule.applyLgbtqDataToUI(record.lgbtqAffirmative||window.LgbtqAffirmativeModule.DEFAULT_LGBTQ_DATA);
        state.lgbtqHivAwareness = record.lgbtqHivAwareness || (window.LgbtqHivAwarenessHub ? window.LgbtqHivAwarenessHub.getDefaultHubState() : null);
        if (window.refreshLgbtqHivAwarenessHub) window.refreshLgbtqHivAwarenessHub(state.lgbtqHivAwareness);
        state.meta.activeSessionKey=activeSession;
        if(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[activeSession])state.selectedIds=SESSION_CONFIG[activeSession].instruments.slice();
        state.answers=(record.submissions&&record.submissions[activeSession]&&record.submissions[activeSession].answers)||{};
        if(window.ClinicalApaExtension) window.ClinicalApaExtension.applyReviewToUI(record.clinicalReview||{});

        state.bullyingContextAnswers=(record.submissions&&record.submissions[activeSession]&&record.submissions[activeSession].bullyingContextAnswers)||[];
        if(typeof renderClinicianReport==="function")renderClinicianReport();
        const longitudinalScores={};
        if (!resultSessionKeys.length) {
          const empty = document.createElement("section");
          empty.className = "rounded-xl border border-amber-200 bg-amber-50/70 p-3";
          empty.textContent = "Belum ada hasil Alat Test Psikologi dari Kuesioner Sesi 1, 2, atau 3 yang tersimpan untuk klien ini. Data jurnaling atau klaster penelitian ditampilkan pada menu terpisah.";
          detail.appendChild(empty);
        }
        resultSessionKeys.forEach(sessionKey=>{
          const submission=record.submissions&&record.submissions[sessionKey];if(!submission)return;
          const section=document.createElement("section");section.className="rounded-xl border border-slate-200 bg-white p-3 space-y-2";
          const title=document.createElement("h5");title.className="font-semibold text-xs";
          title.textContent=sessionKey.toUpperCase()+" • "+(submission.savedAt?new Date(submission.savedAt).toLocaleString("id-ID"):"");section.appendChild(title);
          const identityBox=document.createElement("div");identityBox.className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1";
          const identityTitle=document.createElement("p");identityTitle.className="text-xs font-bold text-slate-800";identityTitle.textContent="1. Identitas Klien";identityBox.appendChild(identityTitle);
          const identityName=document.createElement("p");identityName.className="text-xs text-slate-700";identityName.textContent="Nama: "+(client.clientName||record.clientName||"Belum tercatat");identityBox.appendChild(identityName);
          const identityId=document.createElement("p");identityId.className="text-xs text-slate-700";identityId.textContent="ID Klien: "+String(client.clientId||"—");identityBox.appendChild(identityId);
          const identitySession=document.createElement("p");identitySession.className="text-xs text-slate-700";identitySession.textContent="Sesi: "+sessionKey.toUpperCase()+" • "+(submission.savedAt?new Date(submission.savedAt).toLocaleString("id-ID"):"waktu tidak tersedia");identityBox.appendChild(identitySession);
          section.appendChild(identityBox);
          const instrumentBox=document.createElement("div");instrumentBox.className="rounded-xl border border-slate-200 bg-white p-3 space-y-2";
          const instrumentTitle=document.createElement("p");instrumentTitle.className="text-xs font-bold text-slate-800";instrumentTitle.textContent="Instrumen yang tercatat";instrumentBox.appendChild(instrumentTitle);
          const instrumentIds=(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[sessionKey])?SESSION_CONFIG[sessionKey].instruments:Object.keys(submission.answers||{});
          instrumentIds.forEach(id=>{const row=document.createElement("p");row.className="text-xs text-slate-700";const inst=typeof INSTRUMENTS!=="undefined"?INSTRUMENTS[id]:null;row.textContent=(inst?(inst.title||id):id)+" — "+(Array.isArray((submission.answers||{})[id])?"Jawaban tersimpan":"Belum ada jawaban");instrumentBox.appendChild(row);});
          section.appendChild(instrumentBox);
          const scores={};
          const ids=(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[sessionKey])?SESSION_CONFIG[sessionKey].instruments:[];
          ids.forEach(id=>{
            const inst=typeof INSTRUMENTS!=="undefined"?INSTRUMENTS[id]:null, values=(submission.answers||{})[id];
            if(!inst||typeof inst.score!=="function"||!Array.isArray(values))return;
            const complete=inst.type==="dual-parent"
              ? values.length===inst.items.length&&values.every(v=>v&&typeof v.ibu==="number"&&typeof v.ayah==="number")
              : values.length===inst.items.length&&values.every(v=>typeof v==="number"&&Number.isFinite(v));
            if(!complete)return;
            try { if(inst.type==="bullying")scores[id]=inst.score(values,submission.bullyingContextAnswers||[]); else scores[id]=inst.score(values); }
            catch(error){console.warn("Skoring gagal untuk",id,error);}
          });
          longitudinalScores[sessionKey]=scores;
          const scoreBox=document.createElement("div");scoreBox.className="rounded-lg border border-teal-100 bg-teal-50/60 p-3 space-y-2";
          const scoreTitle=document.createElement("p");scoreTitle.className="text-xs font-bold text-teal-900";scoreTitle.textContent="1. Ringkasan Hasil Skor & Hasil Instrumen";scoreBox.appendChild(scoreTitle);
          if(Object.keys(scores).length){
            Object.entries(scores).forEach(([id,score])=>{const line=document.createElement("p");line.className="text-xs text-slate-700";line.textContent=id+": "+(score.display||"Skor tersedia")+" — "+(score.level||"Deskriptif");scoreBox.appendChild(line);});
          } else {
            const empty=document.createElement("p");empty.className="text-xs text-amber-800";empty.textContent="Belum ada instrumen dengan jawaban lengkap yang dapat dihitung. Periksa kelengkapan data pada sesi ini.";scoreBox.appendChild(empty);
          }
          const sessionInstrumentCodes=ids.map(id=>String(id).toUpperCase());
          const summaryHighlights=(Array.isArray(summaryForm.assessment_highlights)?summaryForm.assessment_highlights:[]).filter(item=>{
            const code=String(item&&item.instrument_code||"").toUpperCase();
            return !code || sessionInstrumentCodes.includes(code) || sessionKey===activeSession;
          });
          if(summaryHighlights.length){
            const sourceTitle=document.createElement("p");sourceTitle.className="pt-2 border-t border-teal-100 text-xs font-bold text-teal-900";sourceTitle.textContent="Makna hasil dari Menu Ringkasan";scoreBox.appendChild(sourceTitle);
            summaryHighlights.forEach(item=>{
              const line=document.createElement("p");line.className="text-xs leading-relaxed text-slate-700";
              line.textContent=[item.client_friendly_title,item.functional_meaning].filter(Boolean).join(": ");scoreBox.appendChild(line);
            });
          }
          section.appendChild(scoreBox);

          const reportRecord=reportSnapshots[sessionKey]||{};
          const reportSections=reportRecord.sections||reportRecord.draft&&reportRecord.draft.sections||{};
          const hasReportSections=["scoringResult","recommendationDirection","normAndCutoffInterpretation","protocolValidityEvaluation","crossValidationTriangulation","caseConceptualization","clinicalIssuesAndFollowUp"].every(key=>typeof reportSections[key]==="string");
          const summaryPractice=(Array.isArray(summaryPlan.home_practice)?summaryPlan.home_practice:[]).map(item=>typeof item==="string"?item:[item&&item.task,item&&item.safety_note].filter(Boolean).join(" — ")).filter(Boolean);
          const recommendationBox=document.createElement("div");recommendationBox.className="rounded-xl border border-violet-100 bg-violet-50/50 p-3 space-y-2";
          const recommendationTitle=document.createElement("p");recommendationTitle.className="text-xs font-bold text-violet-900";recommendationTitle.textContent="2. Rekomendasi Arah Intervensi Klinis";recommendationBox.appendChild(recommendationTitle);
          const summaryPlanLines=[summaryPlan.next_session_focus?"Fokus sesi berikutnya: "+summaryPlan.next_session_focus:"",summaryPractice.length?"Latihan mandiri: "+summaryPractice.join("; "):"",summaryPlan.referral_or_collaboration?"Rujukan/kolaborasi: "+summaryPlan.referral_or_collaboration:""].filter(Boolean);
          const summaryPlanText=document.createElement("p");summaryPlanText.className="text-xs leading-relaxed text-slate-700";summaryPlanText.textContent=summaryPlanLines.length?"Dari Menu Ringkasan — "+summaryPlanLines.join(" • "):"Belum ada rencana tindak lanjut yang diisi pada Menu Ringkasan.";recommendationBox.appendChild(summaryPlanText);
          if(typeof generateInterventions==="function"){
            const generated=generateInterventions(scores);
            (generated.recs||[]).forEach(rec=>{const line=document.createElement("p");line.className="text-xs leading-relaxed text-slate-700";line.textContent=[rec.phase,rec.focus,(rec.actions||[]).join("; ")].filter(Boolean).join(" — ");recommendationBox.appendChild(line);});
          }
          const recommendationEditor=document.createElement("textarea");recommendationEditor.className="w-full min-h-24 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700";recommendationEditor.maxLength=12000;recommendationEditor.setAttribute("aria-label","Edit rekomendasi arah intervensi klinis");
          const savedRecommendation=String(reportSections.recommendationDirection||"");
          recommendationEditor.value=savedRecommendation&& !/^Belum tersedia dari aturan skoring deterministik/i.test(savedRecommendation)
            ? savedRecommendation : summaryPlanLines.join("\n") || savedRecommendation;
          recommendationEditor.placeholder="Tambahkan atau sesuaikan arah intervensi berdasarkan hasil asesmen dan pertimbangan klinis.";
          recommendationBox.appendChild(recommendationEditor);section.appendChild(recommendationBox);

          const interim=document.createElement("div");interim.className="rounded-xl border border-blue-100 bg-blue-50/50 p-3 space-y-2";
          const interimTitle=document.createElement("p");interimTitle.className="text-xs font-bold text-blue-900";interimTitle.textContent="3. Hasil Akhir Sementara dan Observasi Lanjutan";interim.appendChild(interimTitle);
          const interimSummary=[summaryForm.diagnostic_or_working_statement,summaryProgress.improvements&&summaryProgress.improvements.length?"Kemajuan yang teramati: "+summaryProgress.improvements.join("; "):"",summaryProgress.focus_areas&&summaryProgress.focus_areas.length?"Area yang masih perlu diperhatikan: "+summaryProgress.focus_areas.join("; "):"",summaryProgress.session_engagement_note].filter(Boolean).join("\n");
          const interimSource=document.createElement("p");interimSource.className="text-xs leading-relaxed text-slate-700 whitespace-pre-line";interimSource.textContent=interimSummary||"Belum ada kesimpulan sementara atau catatan perkembangan dari Menu Ringkasan.";interim.appendChild(interimSource);
          const observationLabel=document.createElement("label");observationLabel.className="block text-xs font-semibold text-slate-800";observationLabel.textContent="Observasi lanjutan / catatan pemeriksa";
          const observationEditor=document.createElement("textarea");observationEditor.className="mt-1 w-full min-h-32 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700";observationEditor.maxLength=12000;observationEditor.setAttribute("aria-label","Edit hasil akhir sementara dan observasi lanjutan");observationEditor.placeholder="Tambahkan hasil observasi langsung, wawancara, perubahan fungsi, faktor kontekstual, respons intervensi, atau informasi lanjutan yang sudah diverifikasi.";
          observationEditor.value=String(reportSections.clinicalIssuesAndFollowUp||"");
          observationLabel.appendChild(observationEditor);interim.appendChild(observationLabel);
          const saveRow=document.createElement("div");saveRow.className="flex flex-wrap items-center gap-2";
          const saveButton=document.createElement("button");saveButton.type="button";saveButton.className="rounded-lg bg-[#142B4A] px-4 py-2 text-xs font-bold text-white disabled:opacity-50";saveButton.textContent="Simpan Rekomendasi & Observasi";
          const saveStatus=document.createElement("p");saveStatus.className="text-xs text-slate-600";saveStatus.setAttribute("role","status");saveStatus.textContent=hasReportSections?"Perubahan tersimpan dengan revisi laporan per sesi.":"Sumber laporan belum siap. Lengkapi dan simpan sesi asesmen terlebih dahulu.";
          saveButton.disabled=!hasReportSections||reportRecord.status==="final"||!window.ClinicalReportStatusManager;
          saveButton.addEventListener("click",async()=>{
            if(!window.ClinicalReportStatusManager||!hasReportSections)return;
            saveButton.disabled=true;saveStatus.textContent="Menyimpan perubahan…";
            const nextSections=Object.assign({},reportSections,{
              recommendationDirection:recommendationEditor.value,
              clinicalIssuesAndFollowUp:observationEditor.value
            });
            try{
              const saved=await window.ClinicalReportStatusManager.saveSections(client.clientId,sessionKey,state.counselorToken,nextSections,Number(reportRecord.editRevision)||0);
              reportSnapshots[sessionKey]=Object.assign({},reportRecord,{sections:saved.sections||nextSections,editRevision:Number(saved.editRevision)||0});
              saveStatus.textContent="Rekomendasi dan observasi tersimpan. Revisi "+String(saved.editRevision||0)+".";
            }catch(error){saveStatus.textContent=error.message||"Gagal menyimpan. Muat ulang hasil sesi untuk menghindari perubahan tertimpa.";}
            finally{saveButton.disabled=reportRecord.status==="final";}
          });
          saveRow.append(saveButton,saveStatus);interim.appendChild(saveRow);section.appendChild(interim);
          detail.appendChild(section);
        });

        const governance=window.ClinicalGovernanceSuite;
        if(governance) {
          const ordered=(client.sessions||[]).slice().sort((a,b)=>String(record.submissions[a]?.savedAt||"").localeCompare(String(record.submissions[b]?.savedAt||"")));
          const baseline=ordered.length?longitudinalScores[ordered[0]]||{}:{}, latest=ordered.length?longitudinalScores[ordered[ordered.length-1]]||{}:{};
          const trend=document.getElementById("longitudinal-trend-box");
          if(trend) trend.innerHTML=governance.renderLongitudinalHtml(governance.compareLongitudinalScores(baseline,latest));
          const latestSubmission=record.submissions&&record.submissions[activeSession]||{};
          const validity=window.ResponseValidityModule?window.ResponseValidityModule.assessValidity({answersByInstrument:latestSubmission.answers||{},timingByInstrument:record.timingByInstrument||{},instrumentsMap:typeof INSTRUMENTS!=="undefined"?INSTRUMENTS:{},scores:longitudinalScores[activeSession]||{}}):null;
          const soap=governance.generateSoapDraft({scores:longitudinalScores[activeSession]||{},validity:validity,clinicalReview:record.clinicalReview||{},existingSoap:record.soapNote||{}});
          ["subjective","objective","assessment","plan"].forEach(field=>{const input=document.getElementById("soap-"+field);if(input)input.value=soap[field]||"";});
          // Give the late-loaded clinical orchestrator one authenticated, scoped context.
          window.dispatchEvent(new CustomEvent("clinical:client-selected", { detail: {
            clientId: client.clientId, token: state.counselorToken, sessionKey: activeSession,
            clientName: client.clientName || "", ageGender: state.meta.ageGender || "",
            examiner: state.meta.examiner || "Konselor", anonymizedAt: record.anonymizedAt || "", updatedAt: record.clinicalPacketUpdatedAt || (record.soapNote && record.soapNote.updatedAt) || "",
            clinicalReview: record.clinicalReview || {}, soapNote: record.soapNote || {},
            scores: longitudinalScores[activeSession] || {}, validity: validity || {}
          }}));
          const consentSummary=document.getElementById("consent-log-summary");
          if(consentSummary) {
            const consent=record.consentLog;
            consentSummary.textContent=consent&&consent.accepted
              ? "Informed consent: diterima • Versi "+String(consent.version||"-")+" • "+(consent.acceptedAt?new Date(consent.acceptedAt).toLocaleString("id-ID"):"waktu tidak tersedia")
              : "Log informed consent belum tersedia pada rekaman sesi ini.";
          }
          const status=document.getElementById("governance-action-status");
          const action=async(actionName,extra={})=>{const response=await fetch("/api/client-retention",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+state.counselorToken},body:JSON.stringify(Object.assign({clientId:client.clientId,action:actionName},extra))});const result=await response.json();if(!response.ok||!result.ok)throw new Error(result.message||"Aksi tata kelola gagal.");return result;};
          const ttlButton=document.getElementById("btn-save-link-ttl");
          if(ttlButton)ttlButton.onclick=async()=>{const days=Number(document.getElementById("client-link-ttl-days")?.value||7);if(!Number.isInteger(days)||days<1||days>30){if(status)status.textContent="Masukkan TTL antara 1–30 hari.";return;}try{const result=await action("set_ttl",{daysValid:days});if(status)status.textContent="Masa berlaku tautan diperbarui hingga "+new Date(result.record.linkExpiresAt).toLocaleString("id-ID")+". Tautan yang sama tetap digunakan."; }catch(e){if(status)status.textContent=e.message;}};
          const save=document.getElementById("btn-save-soap");
          if(save)save.onclick=async()=>{try{const soapNote={};["subjective","objective","assessment","plan"].forEach(f=>soapNote[f]=document.getElementById("soap-"+f)?.value||"");await action("save_soap",{soapNote});if(status)status.textContent="SOAP tersimpan dan dicatat dalam audit."; }catch(e){if(status)status.textContent=e.message;}};
          const print=document.getElementById("btn-print-spkj-referral");
          if(print)print.onclick=()=>{const html=governance.buildSpkjReferralLetterHtml({meta:{clientId:client.clientId,clientName:client.clientName,ageGender:state.meta.ageGender},scores:longitudinalScores[activeSession]||{},clinicalReview:record.clinicalReview||{},validity:validity});const win=window.open("","_blank");if(!win){if(status)status.textContent="Izinkan pop-up untuk mencetak surat.";return;}win.document.open();win.document.write("<!doctype html><html><head><title>Rujukan Sp.KJ</title><style>@page{size:A4;margin:12mm}body{margin:0}</style></head><body>"+html+"<script>window.onload=function(){window.print();};<\\/script></body></html>");win.document.close();};
          const anon=document.getElementById("btn-anonymize-client");
          if(anon)anon.onclick=async()=>{if(!window.confirm("Anonimkan nama pada metadata klien dan metadata sesi? Teks bebas pada catatan tidak otomatis disamarkan."))return;try{await action("anonymize");if(status)status.textContent="Nama terstruktur dianonimkan. Periksa teks bebas/dokumen terkait secara manual.";await loadSubmittedClients();}catch(e){if(status)status.textContent=e.message;}};
          const remove=document.getElementById("btn-retention-delete");
          if(remove)remove.onclick=async()=>{if(!window.confirm("Hapus permanen data klien, sesi, dokumentasi, dan draf terkait dari KV? Tindakan ini tidak dapat dibatalkan."))return;try{await action("delete");window.dispatchEvent(new CustomEvent("clinical:client-deleted",{detail:{clientId:client.clientId}}));detail.replaceChildren();await loadSubmittedClients();}catch(e){if(status)status.textContent=e.message;}};
        }
        const targetSession=activeSession;
        const completed=Array.isArray(client.completedSessions)&&client.completedSessions.includes(targetSession);
        const next=document.createElement("button");next.type="button";
        next.className="w-full rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";
        next.textContent=completed?"Lanjut ke Rekam Klinis "+targetSession.toUpperCase():"Sesi belum selesai";
        next.disabled=!completed;
        next.addEventListener("click",()=>{
          state.clientId=client.clientId;state.serverRecord=record;
          state.meta.clientName=client.clientName||"";state.meta.activeSessionKey=targetSession;
          state.answers=(record.submissions&&record.submissions[targetSession]&&record.submissions[targetSession].answers)||{};
          state.bullyingContextAnswers=(record.submissions&&record.submissions[targetSession]&&record.submissions[targetSession].bullyingContextAnswers)||[];
          if(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[targetSession])state.selectedIds=SESSION_CONFIG[targetSession].instruments.slice();
          if(typeof renderClinicianReport==="function")renderClinicianReport();
          const recordPanel=document.getElementById("adult-record-panel");
          if(recordPanel)recordPanel.classList.remove("hidden");
          const recordTitle=recordPanel&&recordPanel.querySelector("h3");
          if(recordTitle)recordTitle.textContent="Rekam Klinis — "+targetSession.toUpperCase()+" • "+(client.clientName||"Klien");
          const recordTab=nav.querySelector('[data-section="adult-record"]');
          if(recordTab)recordTab.click();
        });
        detail.appendChild(next);

        const deleteButton=document.createElement("button");
        deleteButton.type="button";
        deleteButton.className="w-full rounded-xl border border-red-300 bg-white px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50";
        deleteButton.textContent="Hapus Klien";
        deleteButton.addEventListener("click",async()=>{
          const confirmed=window.confirm("Hapus permanen klien "+(client.clientName||client.clientId)+"? Seluruh jawaban asesmen, rekam klinis, hasil analisis, dokumentasi, dan riwayat terkait klien ini akan dihapus. Tindakan ini tidak dapat dibatalkan.");
          if(!confirmed)return;
          deleteButton.disabled=true;deleteButton.textContent="Menghapus data klien…";
          try{
            const deleted=await fetch("/api/client?clientId="+encodeURIComponent(client.clientId),{method:"DELETE",headers:{Authorization:"Bearer "+state.counselorToken}});
            const result=await deleted.json();
            if(!deleted.ok||!result.ok)throw new Error(result.message||"Klien gagal dihapus.");
            window.dispatchEvent(new CustomEvent("clinical:client-deleted",{detail:{clientId:client.clientId}}));
            if(state.clientId===client.clientId){
              state.clientId="";state.serverRecord=null;state.answers={};state.bullyingContextAnswers=[];state.timingByInstrument={};
              state.meta.clientName="";state.meta.normalizedClientName="";state.meta.activeSessionKey="sesi1";
              if(typeof renderClinicianReport==="function")renderClinicianReport();
            }
            detail.replaceChildren();
            const listStatus=document.getElementById("clients-results-status");
            if(listStatus)listStatus.textContent="Data klien berhasil dihapus.";
            await loadSubmittedClients();
          }catch(error){
            deleteButton.disabled=false;deleteButton.textContent="Hapus Klien";
            window.alert(error.message||"Gagal menghapus data klien.");
          }
        });
        detail.appendChild(deleteButton);
      } catch(error) {
        const err=document.createElement("p");err.className="text-xs text-red-600";err.textContent=error.message||"Hasil tidak dapat dimuat.";detail.appendChild(err);
      }
    }

    nav.addEventListener("click",event=>{
      const button=event.target.closest("[data-section]");if(!button)return;
      const selected=button.dataset.section;
      const sectionMeta=sections.find(item=>item.id===selected);
      if(sectionMeta && navPopup) {
        navPopup.textContent=sectionMeta.label;
        navPopup.hidden=false;
        const navRect=nav.getBoundingClientRect();
        const buttonRect=button.getBoundingClientRect();
        navPopup.style.left=(buttonRect.left+buttonRect.width/2)+"px";
        navPopup.style.transform="translateX(-50%)";
        navPopup.style.bottom=(window.innerHeight-navRect.top+10)+"px";
        window.clearTimeout(navPopupTimer);
        navPopupTimer=window.setTimeout(()=>{navPopup.hidden=true;},1500);
      }
      nav.querySelectorAll("[data-section]").forEach(tab=>{
        tab.setAttribute("aria-selected",tab===button?"true":"false");
        tab.classList.remove("is-pop");
      });
      // Replay the pop animation on every activation, including the current tab.
      void button.offsetWidth;
      button.classList.add("is-pop");
      button.addEventListener("animationend",function clearPop(event){
        if(event.animationName!=="dashboardNavPop")return;
        button.classList.remove("is-pop");
        button.removeEventListener("animationend",clearPop);
      });
      content.querySelectorAll(".dashboard-section-panel").forEach(page=>page.classList.toggle("is-active",page.id==="dashboard-section-"+selected));
      if(selected==="documentation" || selected==="overview")loadSubmittedClients();
      if(selected==="adult-record") {
        adultRecord.classList.remove("hidden");
        adultRecord.scrollIntoView({block:"nearest",behavior:"smooth"});
        const recordStatus=document.getElementById("record-status");
        if(typeof window.openAdultClinicalRecord==="function") {
          window.requestAnimationFrame(()=>window.openAdultClinicalRecord());
        } else if(recordStatus) {
          recordStatus.textContent="Modul rekam klinis belum siap. Muat ulang halaman dan coba kembali.";
        }
      }
    });
    document.getElementById("btn-refresh-client-results")?.addEventListener("click",loadSubmittedClients);
    window.refreshSubmittedClients=loadSubmittedClients;
  };

  const boot=()=>{try{initDashboardLayout();}catch(error){console.error("Dashboard layout initialization failed:",error);}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();