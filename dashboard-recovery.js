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

  function createResultsPanel(host) {
    let results = byId("clients-results-panel");
    if (!results) {
      results = document.createElement("section");
      results.id = "clients-results-panel";
      results.className = "glass-panel rounded-2xl p-4 space-y-3";
      results.innerHTML =
        '<div class="border-b border-slate-200 pb-3"><h3 class="text-base font-bold text-slate-900">Klien & Hasil Asesmen</h3><p class="mt-1 text-xs text-slate-600">Pilih klien untuk melihat jawaban, skor, dan tindak lanjut.</p></div>' +
        '<div class="flex items-center justify-between gap-2"><p id="clients-results-status" class="text-xs text-slate-500" role="status">Daftar klien belum dimuat.</p><button id="btn-refresh-client-results" type="button" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold">Muat ulang</button></div>' +
        '<div id="clients-results-list" class="grid grid-cols-1 sm:grid-cols-2 gap-2"></div>' +
        '<div id="client-result-detail" class="hidden space-y-3 border-t border-slate-200 pt-4"></div>';
    }
    if (results.parentElement !== host) host.appendChild(results);
    results.classList.remove("hidden");
    return results;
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
      recoveryMounted = true;
      if (window.refreshSubmittedClients) window.refreshSubmittedClients();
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
      { id:"affirmative", label:"LGBTQ+ dan HIV Awareness", icon:"♡", nodes:[affirmative] },
      { id:"documentation", label:"Hasil Asesmen", icon:"▤", nodes:[summaryMenu, summaryWorkspace, documentation] },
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
      definition.nodes.forEach(node => {
        if (node && node !== page) page.appendChild(node);
      });
      if (definition.id === "documentation") createResultsPanel(page);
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

    nav.addEventListener("click", event => {
      const button = event.target.closest("[data-section]");
      if (!button) return;
      const selected = button.dataset.section;
      nav.querySelectorAll("[data-section]").forEach(tab => tab.setAttribute("aria-selected", tab === button ? "true" : "false"));
      content.querySelectorAll(".dashboard-section-panel").forEach(page => page.classList.toggle("is-active", page.id === "dashboard-section-" + selected));
      if (selected === "documentation" && window.refreshSubmittedClients) window.refreshSubmittedClients();
      if (selected === "adult-record") {
        if (adultRecord) adultRecord.classList.remove("hidden");
        if (typeof window.openAdultClinicalRecord === "function") window.requestAnimationFrame(() => window.openAdultClinicalRecord());
      }
      window.dispatchEvent(new CustomEvent("dashboard:section-changed", { detail:{ section:selected } }));
    });

    // Keep any unrecognized original dashboard block reachable rather than discarding it.
    const known = new Set([summary, sessionTools, affirmative, documentation, summaryMenu, summaryWorkspace, adultRecord, journal].filter(Boolean));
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
    if (window.refreshSubmittedClients) window.refreshSubmittedClients();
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
    observer.observe(document.body, { childList:true, subtree:true });
    window.addEventListener("pageshow", attempt);
    window.addEventListener("dashboard:recovered", () => {
      if (window.GeneralAIAssistant && typeof window.GeneralAIAssistant.refreshVisibility === "function") window.GeneralAIAssistant.refreshVisibility();
    });
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once:true });
  else start();
})();
