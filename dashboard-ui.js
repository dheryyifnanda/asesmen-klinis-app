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
    if (!sessionTools || !documentation || !summary || !adultRecord) {
      console.error("Dashboard layout: required sections are missing.");
      return;
    }

    const aiPanel = document.getElementById("ai-clinical-panel");
    const reportHeader = document.getElementById("report-client-title")?.closest(".glass-panel");
    const alerts = document.getElementById("clinical-alerts");
    const scores = document.getElementById("score-cards-grid")?.parentElement;
    const recommendations = document.getElementById("intervention-recommendations")?.closest(".glass-panel");
    if (!aiPanel || !reportHeader || !alerts || !scores || !recommendations) {
      console.error("Dashboard layout: summary content is incomplete.");
      return;
    }

    const style = document.createElement("style");
    style.id = "dashboard-section-layout-style";
    style.textContent = `
      #clinician-report-panel { gap:1.35rem; padding-bottom:2rem; max-width:72rem; margin-inline:auto; }
      #clinician-main-content { display:flex; flex-direction:column; gap:1rem; }
      .dashboard-workspace-hero { position:relative; overflow:hidden; isolation:isolate; display:flex; align-items:center; justify-content:space-between; gap:1rem; padding:1.35rem 1.5rem; border-radius:1.25rem; color:#fff; background:linear-gradient(115deg,#102641 0%,#183d5b 58%,#087f7b 100%); box-shadow:0 16px 34px rgba(20,43,74,.15); }
      .dashboard-workspace-hero:after { content:""; position:absolute; z-index:-1; width:15rem; height:15rem; right:-4rem; top:-8rem; border:1px solid rgba(255,255,255,.16); border-radius:50%; box-shadow:0 0 0 2rem rgba(255,255,255,.035),0 0 0 4rem rgba(255,255,255,.025); }
      .dashboard-workspace-kicker { color:#9ce7df; font-size:.66rem; font-weight:800; letter-spacing:.17em; text-transform:uppercase; }
      .dashboard-workspace-title { margin-top:.3rem; color:#fff; font-size:clamp(1.15rem,2.5vw,1.55rem); line-height:1.2; font-weight:800; letter-spacing:-.025em; }
      .dashboard-workspace-copy { margin-top:.4rem; max-width:38rem; color:#d5e4ee; font-size:.78rem; line-height:1.55; }
      .dashboard-workspace-mark { display:grid; flex:0 0 auto; width:3.15rem; height:3.15rem; place-items:center; border:1px solid rgba(255,255,255,.25); border-radius:1rem; background:rgba(255,255,255,.1); color:#c8f5ef; font-size:1.45rem; }
      .dashboard-section-nav { position:sticky; top:4.5rem; z-index:20; display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.4rem; padding:.45rem; background:rgba(255,255,255,.94); border:1px solid #e2eaf0; border-radius:1rem; box-shadow:0 6px 20px rgba(20,43,74,.07); backdrop-filter:blur(14px); }
      .dashboard-section-tab { display:flex; align-items:center; justify-content:center; gap:.5rem; min-width:0; min-height:3rem; padding:.7rem .8rem; border:1px solid transparent; border-radius:.72rem; color:#526579; font-size:.78rem; font-weight:750; transition:background .18s ease,color .18s ease,box-shadow .18s ease; }
      .dashboard-section-tab > span:first-child { display:grid; width:1.55rem; height:1.55rem; flex:0 0 auto; place-items:center; border-radius:.5rem; background:#edf3f7; color:#35516b; font-size:.95rem; }
      .dashboard-section-tab:hover { background:#f4f8fa; color:#142b4a; }
      .dashboard-section-tab[aria-selected="true"] { border-color:#173d59; background:#142b4a; color:#fff; box-shadow:0 5px 12px rgba(20,43,74,.17); }
      .dashboard-section-tab[aria-selected="true"] > span:first-child { background:rgba(255,255,255,.14); color:#a8eee5; }
      .dashboard-section-tab:focus-visible { outline:3px solid rgba(15,159,154,.32); outline-offset:2px; }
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
        .dashboard-workspace-hero { padding:1.1rem 1rem; border-radius:1rem; }
        .dashboard-workspace-mark { width:2.65rem; height:2.65rem; border-radius:.85rem; }
        .dashboard-section-nav { position:sticky; top:3.7rem; grid-template-columns:repeat(2,minmax(0,1fr)); gap:.3rem; padding:.35rem; border-radius:.9rem; }
        .dashboard-section-tab { justify-content:flex-start; min-height:2.8rem; padding:.55rem .6rem; font-size:.73rem; }
        #clients-results-list { grid-template-columns:1fr; }
        #clients-results-panel { padding:1rem; }
      }
      @media(prefers-reduced-motion:reduce) { .dashboard-section-panel.is-active, .dashboard-section-tab, #clients-results-list button { animation:none; transition:none; } }
    `;
    if (!document.getElementById(style.id)) document.head.appendChild(style);

    const nav = document.createElement("nav");
    nav.className = "dashboard-section-nav no-print";
    nav.setAttribute("aria-label","Bagian dashboard konselor");

    const hero = document.createElement("header");
    hero.className = "dashboard-workspace-hero no-print";
    hero.innerHTML = '<div><p class="dashboard-workspace-kicker">Ruang kerja profesional</p><h1 class="dashboard-workspace-title">Dashboard Konselor</h1><p class="dashboard-workspace-copy">Kelola akses sesi, tinjau hasil asesmen, dan lanjutkan dokumentasi klinis dalam satu ruang kerja yang terstruktur.</p></div><div class="dashboard-workspace-mark" aria-hidden="true">✦</div>';

    const content = document.createElement("div");
    content.className = "dashboard-section-content";
    const sections = [
      {id:"overview",label:"Ringkasan",icon:"▦",nodes:[aiPanel,reportHeader,alerts,scores,recommendations]},
      {id:"clients",label:"Klien & Sesi",icon:"♙",nodes:[sessionTools]},
      {id:"documentation",label:"Hasil Asesmen",icon:"▤",nodes:[]},
      {id:"adult-record",label:"Rekam Klinis",icon:"＋",nodes:[adultRecord]}
    ];
    sections.forEach((section,index) => {
      const button=document.createElement("button");
      button.type="button"; button.className="dashboard-section-tab";
      button.dataset.section=section.id; button.setAttribute("role","tab");
      button.setAttribute("aria-controls","dashboard-section-"+section.id);
      button.setAttribute("aria-selected",index===0?"true":"false");
      button.innerHTML='<span aria-hidden="true">'+section.icon+'</span><span>'+section.label+'</span>';
      nav.appendChild(button);

      const page=document.createElement("section");
      page.className="dashboard-section-panel"+(index===0?" is-active":"");
      page.id="dashboard-section-"+section.id;
      page.setAttribute("role","tabpanel");
      page.setAttribute("aria-label",section.label);
      section.nodes.forEach(node=>{if(node)page.appendChild(node);});
      content.appendChild(page);
    });

    // The old general documentation form is no longer a dashboard menu.
    documentation.classList.add("hidden");
    const resultsPanel=document.createElement("section");
    resultsPanel.id="clients-results-panel";
    resultsPanel.className="glass-panel rounded-2xl p-5 sm:p-6 space-y-4";
    resultsPanel.innerHTML='<div class="border-b border-slate-200 pb-3"><h3 class="text-base font-bold text-slate-900">Klien & Hasil Asesmen</h3><p class="mt-1 text-xs text-slate-600">Daftar klien yang telah mengirim jawaban kuesioner.</p></div><div class="flex items-center justify-between gap-2"><p id="clients-results-status" class="text-xs text-slate-500" role="status">Daftar klien belum dimuat.</p><button id="btn-refresh-client-results" type="button" class="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold">Muat ulang</button></div><div id="clients-results-list" class="space-y-2"></div><div id="client-result-detail" class="hidden space-y-3 border-t border-slate-200 pt-4"></div>';
    content.querySelector("#dashboard-section-documentation").appendChild(resultsPanel);

    main.replaceChildren(hero,nav,content);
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
        if(!Array.isArray(data.clients)||!data.clients.length){status.textContent="Belum ada klien yang mengirim jawaban kuesioner.";return;}
        status.textContent=data.clients.length+" klien telah mengirim jawaban.";
        data.clients.forEach(client=>{
          const button=document.createElement("button");button.type="button";
          button.className="w-full rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-teal-300 focus:outline-none focus:ring-2 focus:ring-teal-500";
          const name=document.createElement("div");name.className="font-bold text-sm text-slate-900";name.textContent=client.clientName||"Klien";
          const meta=document.createElement("div");meta.className="mt-1 text-xs text-slate-600";
          meta.textContent=(client.clientId||"")+" • "+(client.sessions||[]).map(x=>x.toUpperCase()).join(", ")+" • Terakhir: "+String(client.latestSession||"").toUpperCase();
          button.append(name,meta);button.addEventListener("click",()=>showClientResult(client));host.appendChild(button);
        });
      } catch(error){status.textContent=error.message||"Gagal memuat daftar klien.";}
    }

    async function showClientResult(client) {
      const detail=document.getElementById("client-result-detail");
      detail.classList.remove("hidden");detail.replaceChildren();
      const heading=document.createElement("h4");heading.className="font-bold text-sm text-slate-900";
      heading.textContent="Hasil asesmen — "+(client.clientName||"Klien");detail.appendChild(heading);
      try {
        const response=await fetch("/api/client-session?clientId="+encodeURIComponent(client.clientId),{headers:{Authorization:"Bearer "+state.counselorToken}});
        const payload=await response.json();
        if(!response.ok||!payload.ok)throw new Error(payload.message||"Hasil tidak dapat dimuat.");
        const record=payload.record||{};
        (client.sessions||[]).forEach(sessionKey=>{
          const submission=record.submissions&&record.submissions[sessionKey];if(!submission)return;
          const section=document.createElement("section");section.className="rounded-xl border border-slate-200 bg-white p-3 space-y-2";
          const title=document.createElement("h5");title.className="font-semibold text-xs";
          title.textContent=sessionKey.toUpperCase()+" • "+(submission.savedAt?new Date(submission.savedAt).toLocaleString("id-ID"):"");section.appendChild(title);
          const answers=document.createElement("div");answers.className="space-y-3 text-xs text-slate-700";
          Object.entries(submission.answers||{}).forEach(([instrument,values])=>{
            const inst=typeof INSTRUMENTS!=="undefined"?INSTRUMENTS[instrument]:null;
            const group=document.createElement("div");group.className="rounded-lg bg-slate-50 p-3";
            const name=document.createElement("div");name.className="font-semibold text-slate-800";name.textContent=inst?(inst.title||instrument):instrument;group.appendChild(name);
            if(Array.isArray(values)&&inst&&Array.isArray(inst.items)){
              const list=document.createElement("ol");list.className="mt-2 list-decimal space-y-1 pl-4";
              values.forEach((value,index)=>{
                const li=document.createElement("li");const item=inst.items[index];
                const question=typeof item==="string"?item:(item&&(item.text||item.question))||("Butir "+(index+1));
                const option=(inst.scale||[]).find(x=>x.value===value);
                li.textContent=question+" — "+(value&&typeof value==="object"?JSON.stringify(value):(option?option.label:String(value)));
                list.appendChild(li);
              });
              group.appendChild(list);
              try {
                if(typeof inst.score==="function"&&values.every(v=>typeof v==="number")){
                  const score=inst.score(values);
                  if(score&&score.display){const summary=document.createElement("p");summary.className="mt-2 font-semibold text-slate-800";summary.textContent="Skor lokal: "+score.display;group.appendChild(summary);}
                }
              }catch(_){}
            } else {
              const raw=document.createElement("pre");raw.className="mt-2 whitespace-pre-wrap break-words";raw.textContent=JSON.stringify(values);group.appendChild(raw);
            }
            answers.appendChild(group);
          });
          if(!answers.childNodes.length)answers.textContent="Jawaban tidak tersedia";
          section.appendChild(answers);detail.appendChild(section);
        });
        const targetSession=client.latestSession;
        const completed=Array.isArray(client.completedSessions)&&client.completedSessions.includes(targetSession);
        const next=document.createElement("button");next.type="button";
        next.className="w-full rounded-xl bg-[#142B4A] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50";
        next.textContent=completed?"Lanjut ke Rekam Klinis "+targetSession.toUpperCase():"Sesi belum selesai";
        next.disabled=!completed;
        next.addEventListener("click",()=>{
          state.clientId=client.clientId;state.serverRecord=record;
          state.meta.clientName=client.clientName||"";state.meta.activeSessionKey=targetSession;
          const recordPanel=document.getElementById("adult-record-panel");
          if(recordPanel)recordPanel.classList.remove("hidden");
          const recordTitle=recordPanel&&recordPanel.querySelector("h3");
          if(recordTitle)recordTitle.textContent="Rekam Klinis — "+targetSession.toUpperCase()+" • "+(client.clientName||"Klien");
          const recordTab=nav.querySelector('[data-section="adult-record"]');
          if(recordTab)recordTab.click();
          if(typeof window.openAdultClinicalRecord==="function")window.openAdultClinicalRecord();
          else {
            const status=document.getElementById("record-status");
            if(status)status.textContent="Modul rekam klinis belum siap. Muat ulang halaman dan coba kembali.";
          }
        });
        detail.appendChild(next);
      } catch(error) {
        const err=document.createElement("p");err.className="text-xs text-red-600";err.textContent=error.message||"Hasil tidak dapat dimuat.";detail.appendChild(err);
      }
    }

    nav.addEventListener("click",event=>{
      const button=event.target.closest("[data-section]");if(!button)return;
      const selected=button.dataset.section;
      nav.querySelectorAll("[data-section]").forEach(tab=>tab.setAttribute("aria-selected",tab===button?"true":"false"));
      content.querySelectorAll(".dashboard-section-panel").forEach(page=>page.classList.toggle("is-active",page.id==="dashboard-section-"+selected));
      if(selected==="documentation")loadSubmittedClients();
      if(selected==="adult-record")adultRecord.scrollIntoView({block:"nearest",behavior:"smooth"});
    });
    document.getElementById("btn-refresh-client-results")?.addEventListener("click",loadSubmittedClients);
    window.refreshSubmittedClients=loadSubmittedClients;
  };

  const boot=()=>{try{initDashboardLayout();}catch(error){console.error("Dashboard layout initialization failed:",error);}};
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});
  else boot();
})();