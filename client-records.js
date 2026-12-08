(function () {
  "use strict";
  const css = `
  #clinical-workspace{margin-top:1.25rem;color:#172b43;width:100%;max-width:none;min-width:0}  #clinician-main-content{width:100%;max-width:none;min-width:0}  #clinical-workspace .cw-grid{grid-template-columns:minmax(230px,.34fr) minmax(0,1fr);align-items:start}  #clinical-workspace .cw-grid.cw-focus-detail{grid-template-columns:minmax(0,1fr)}  #clinical-workspace .cw-grid.cw-focus-detail #cw-list-card{display:none}  #clinical-workspace #cw-detail{min-width:0;width:100%}  #clinical-workspace .cw-back-list{display:inline-flex;align-items:center;gap:6px;margin:0 0 10px;padding:8px 12px;background:#eef4ff;color:#315ca7;border:1px solid rgba(100,149,237,.35)}
  #clinical-workspace .cw-card{background:rgba(255,255,255,.72);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);border:1px solid rgba(100,149,237,.25);border-radius:20px;padding:16px;box-shadow:0 12px 28px rgba(100,149,237,.10)}
  #clinical-workspace .cw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
  #clinical-workspace input,#clinical-workspace textarea,#clinical-workspace select{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:9px;background:rgba(255,255,255,.85);font:inherit;font-size:13px}
  #clinical-workspace textarea{min-height:clamp(130px,20dvh,260px);resize:vertical}
  #clinical-workspace button{border-radius:10px;padding:9px 12px;font-size:12px;font-weight:700}
  #clinical-workspace .cw-primary{background:linear-gradient(135deg,#8B5CF6,#8f14b8);color:white}
  #clinical-workspace .cw-soft{background:rgba(100,149,237,.13);color:#315ca7;border:1px solid rgba(100,149,237,.3)}
  #clinical-workspace .cw-client{display:flex;justify-content:space-between;gap:8px;align-items:center;text-align:left;width:100%;background:rgba(255,255,255,.65);border:1px solid #e2e8f0;margin-top:8px}
  #clinical-workspace .cw-tabs{display:flex;gap:6px;overflow:auto;margin:12px 0}
  #clinical-workspace .cw-tab[aria-selected=true]{background:#8B5CF6;color:white}
  #clinical-workspace .cw-panel[hidden],#clinical-workspace [hidden]{display:none!important}
  #clinical-workspace .cw-row{display:grid;gap:5px;margin:9px 0}
  #clinical-workspace .cw-muted{font-size:11px;color:#64748b}
  #clinical-workspace .cw-lock{filter:blur(5px);user-select:none}
  #clinical-workspace .cw-avatar{width:100%;height:100%;object-fit:cover;border-radius:18px;background:#e2e8f0}
  #clinical-workspace .cw-photo-frame{position:relative;display:grid;place-items:center;width:116px;height:116px;overflow:hidden;border:1.5px dashed #8ba9d8;border-radius:20px;background:#eff5ff;cursor:pointer}
  #clinical-workspace .cw-photo-frame:focus-within{outline:3px solid rgba(100,149,237,.35)}
  #clinical-workspace .cw-photo-hint{position:absolute;inset:auto 4px 5px;background:rgba(15,35,65,.78);color:#fff;border-radius:8px;padding:4px;font-size:10px;text-align:center}
  #clinical-workspace .cw-action-row{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px;padding-top:14px;border-top:1px solid #dbe4f1}
  #clinical-workspace .cw-danger{border:1px solid #fecaca;background:#fff;color:#b91c1c}
  #clinical-workspace .cw-assessment{white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;line-height:1.6;color:#334155}
  #clinical-workspace .cw-ai-editor{width:100%;min-height:clamp(230px,34dvh,460px);resize:vertical;white-space:pre-wrap;overflow:hidden;line-height:1.65;background:rgba(255,255,255,.94);border:1px solid rgba(139,92,246,.22);border-radius:13px;padding:12px;font-size:13px;color:#243247}
  #clinical-workspace .cw-ai-editor:focus{outline:2px solid rgba(139,92,246,.32);border-color:#8B5CF6}
  #clinical-workspace .cw-ai-head{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0}
  #clinical-workspace .cw-ai-section{margin:9px 0;border-color:rgba(143,20,184,.18)}
  #clinical-workspace .cw-ai-save{background:#6495ED;color:white}
  #clinical-workspace .cw-ai-status{font-size:11px;color:#64748b;min-height:16px}
  #clinical-workspace .cw-audit-list{display:grid;gap:9px}
  #clinical-workspace .cw-audit-item{display:grid;gap:6px;margin:0;padding:13px 15px}
  #clinical-workspace .cw-audit-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
  #clinical-workspace .cw-audit-error{border-color:#fecaca;color:#991b1b}
  #clinical-workspace input[readonly]{background:#f1f5f9;color:#334155}
  @media(max-width:760px){#clinical-workspace .cw-grid{grid-template-columns:minmax(0,1fr)}#clinical-workspace .cw-grid.cw-focus-detail{grid-template-columns:minmax(0,1fr)}#clinical-workspace .cw-ai-editor{min-height:clamp(220px,38dvh,420px)}#clinical-workspace .cw-action-row{grid-template-columns:1fr}}
  `;
  function el(tag, attrs, content) {
    const node=document.createElement(tag);
    Object.entries(attrs||{}).forEach(([k,v])=>{if(k==="class")node.className=v;else if(k==="text")node.textContent=v;else node.setAttribute(k,v);});
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function start() {
    const host=document.getElementById("dashboard-section-documentation")||document.getElementById("clinician-main-content");
    if(!host||document.getElementById("clinical-workspace"))return;
    const style=el("style",{});style.textContent=css;document.head.appendChild(style);
    const root=el("section",{id:"clinical-workspace","aria-label":"Daftar dan rekam klinis klien"});
    root.innerHTML=`
      <div class="cw-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div><div class="cw-muted" style="color:#6495ED;font-weight:800;letter-spacing:.08em">RUANG KERJA KLINIS</div><h2 style="font-size:18px;font-weight:800;margin:3px 0">Daftar Klien &amp; Rekam Klinis</h2><p class="cw-muted">Data identitas dan catatan klinis hanya tampil setelah autentikasi konselor.</p></div>
          <button id="cw-lock" class="cw-soft" type="button">🔒 Kunci Cepat</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><input id="cw-search" type="search" placeholder="Cari ID / nama klien" style="flex:1;min-width:180px"><button id="cw-refresh" class="cw-soft" type="button">Muat ulang</button><button id="cw-unlock" class="cw-primary" type="button">Buka Ruang Kerja</button></div>
        <p id="cw-status" class="cw-muted" role="status" style="margin-top:9px">Akses rekam klinis terkunci.</p>
      </div>
      <div class="cw-grid" style="margin-top:12px">
        <div class="cw-card" id="cw-list-card"><h3 style="font-weight:800">Daftar Klien</h3><div id="cw-list" aria-live="polite"></div></div>
        <div class="cw-card" id="cw-detail"><p class="cw-muted">Pilih klien setelah ruang kerja dibuka untuk melihat profil dan catatan klinis.</p></div>
      </div>
`;
    host.appendChild(root);
    const $=id=>root.querySelector("#"+id);
    let clients=[], selected=null, workspaceOpen=true, filter="";
    const inFlightRequests=new Map();
    const counselorToken=()=>{try{return sessionStorage.getItem("asesmen_counselor_token")||""}catch(_){return""}};
    const headers=()=>({"Authorization":"Bearer "+counselorToken()});
    const unlocked=()=>Boolean(workspaceOpen&&counselorToken());
    function expireCounselorSession(){
      try{sessionStorage.removeItem("asesmen_counselor_token");}catch(_){}
      lock();
      window.dispatchEvent(new CustomEvent("asesmen:counselor-session-expired"));
    }
    const status=(s)=>$("cw-status").textContent=s;
    function lock(){workspaceOpen=false;selected=null;clients=[];$("cw-detail").textContent="Akses terkunci. Buka ruang kerja setelah login untuk melihat data.";renderList();status("Akses rekam klinis terkunci.");}
    async function openWorkspace(){if(!counselorToken()){status("Login konselor diperlukan. Silakan masuk kembali.");return;}workspaceOpen=true;await loadList();}
    async function request(url,opts={}){const r=await fetch(url,{...opts,headers:{...headers(),...(opts.headers||{})},cache:"no-store"});const d=await r.json().catch(()=>({}));if(r.status===401){expireCounselorSession();throw Error("Sesi login konselor berakhir atau tidak lagi valid. Silakan login kembali.");}if(r.status===423||d.locked){lock();throw Error(d.message||"Akses terkunci.");}if(!r.ok||!d.ok)throw Error(d.message||"Permintaan gagal.");return d;}
    async function loadList(){if(!unlocked()){clients=[];renderList();status("Daftar klien terkunci. Buka ruang kerja setelah login untuk memuat identitas klien.");return;}try{const d=await request("/api/clients");clients=d.clients||[];renderList();status("Menampilkan "+clients.length+" klien.");}catch(e){status(e.message);}}
    function renderList(){const grid=root.querySelector(".cw-grid");if(grid)grid.classList.toggle("cw-focus-detail",Boolean(selected));const list=$("cw-list");list.replaceChildren();const q=$("cw-search").value.trim().toLowerCase();const rows=clients.filter(c=>(c.clientId+" "+(c.clientName||"")+" "+(c.sessions||[]).join(" ")).toLowerCase().includes(q));if(!rows.length){list.append(el("p",{class:"cw-muted",text:"Tidak ada klien yang cocok."}));return;}rows.forEach(c=>{const b=el("button",{type:"button",class:"cw-client"});const left=el("span",{});left.append(el("strong",{text:unlocked()?(c.clientName||"Klien"):"Klien • "+String(c.clientId).slice(-6)}),el("span",{class:"cw-muted",text:c.clientId+" • "+(c.age||"Usia belum tercatat")+" • "+(c.gender||"Jenis kelamin belum tercatat")}));b.append(left,el("span",{class:"cw-muted",text:(c.sessionCount||0)+" sesi"}));b.addEventListener("click",()=>{if(!unlocked()){openWorkspace();return;}openClient(c.clientId);});list.append(b);});}
    const field=(label,id,value="",multiline=false)=>{const wrap=el("label",{class:"cw-row"});wrap.append(el("span",{class:"cw-muted",text:label}));const input=el(multiline?"textarea":"input",{id});input.value=value||"";wrap.append(input);return wrap;};
    function switchTab(name){root.querySelectorAll(".cw-tab").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));root.querySelectorAll(".cw-panel").forEach(p=>p.hidden=p.id!=="cw-panel-"+name);if(name==="audit")loadClinicalAudit();}
    const AUDIT_ACTION_LABELS={
      anonymize_client_name:"Anonimisasi identitas klien",
      set_client_link_ttl:"Mengubah masa berlaku tautan klien",
      autosave_clinical_packet:"Menyimpan otomatis dokumentasi klinis",
      save_soap_note:"Menyimpan catatan SOAP",
      deterministic_clinical_draft_skipped:"Pembuatan draf deterministik dilewati",
      deterministic_clinical_draft_created:"Draf klinis deterministik dibuat",
      deterministic_clinical_draft_failed:"Pembuatan draf deterministik gagal",
      client_gemini_ai_consent_accepted:"Persetujuan pemrosesan Gemini diberikan",
      client_gemini_ai_consent_not_granted:"Persetujuan pemrosesan Gemini tidak diberikan",
      withdraw_lgbtq_affirmative:"Persetujuan modul afirmatif ditarik",
      save_lgbtq_affirmative:"Data modul afirmatif disimpan",
      save_lgbtq_hiv_awareness_hub:"Data modul awareness disimpan",
      view_report_snapshot:"Melihat ringkasan laporan",
      edit_clinical_report_content:"Mengubah isi laporan klinis",
      save_report_draft:"Menyimpan draf laporan",
      finalize_clinical_report:"Mengesahkan laporan final",
      reopen_clinical_report:"Membuka kembali laporan final",
      ai_assessment_section_revised:"Merevisi bagian analisis asesmen",
      clinical_ai_blocked_provider_adapter_unavailable:"Permintaan AI klinis diblokir: adapter tidak tersedia",
      clinical_ai_blocked_anthropic_gate:"Permintaan AI klinis diblokir oleh gerbang persetujuan",
      ai_processing_blocked_without_anthropic_consent:"Pemrosesan AI diblokir: persetujuan tidak tersedia",
      affirmative_ai_draft_generated:"Draf analisis modul afirmatif dibuat",
      generate_session_record_ai_draft:"Draf rekam sesi dibuat",
      generate_ai_clinical_draft:"Draf analisis klinis dibuat",
      view_adult_clinical_record:"Melihat rekam klinis dewasa",
      update_adult_clinical_record:"Memperbarui rekam klinis dewasa",
      auto_end_telecounseling:"Sesi telekonseling diakhiri otomatis",
      create_telecounseling_invitation:"Undangan telekonseling dibuat",
      revoke_telecounseling_invitation:"Akses telekonseling dicabut"
    };
    function auditActionLabel(action){const key=String(action||"");return AUDIT_ACTION_LABELS[key]||key.replace(/_/g," ").replace(/\b[a-z]/g,c=>c.toUpperCase())||"Aktivitas tercatat";}
    async function loadClinicalAudit(){
      const panel=$("cw-panel-audit");
      if(!panel||!selected)return;
      panel.replaceChildren();
      const head=el("div",{class:"cw-ai-head"});
      const heading=el("div",{});
      heading.append(el("strong",{text:"Riwayat Aktivitas Klien"}),el("p",{class:"cw-muted",text:"Catatan aktivitas terbaru yang tercatat pada sistem. Isi catatan klinis dan rincian sensitif tidak ditampilkan di daftar ini."}));
      const refresh=el("button",{type:"button",class:"cw-soft",text:"Muat ulang"});
      refresh.addEventListener("click",loadClinicalAudit);
      head.append(heading,refresh);
      const list=el("div",{class:"cw-audit-list","aria-live":"polite"});
      list.append(el("p",{class:"cw-muted",text:"Memuat riwayat aktivitas…"}));
      panel.append(head,list);
      refresh.disabled=true;
      const requestedClientId=selected.clientId;
      try{
        const result=await request("/api/clinical-audit?clientId="+encodeURIComponent(requestedClientId));
        if(!selected||selected.clientId!==requestedClientId)return;
        const entries=Array.isArray(result.entries)?result.entries:[];
        list.replaceChildren();
        if(!entries.length){list.append(el("div",{class:"cw-card",text:"Belum ada aktivitas yang tercatat untuk klien ini."}));return;}
        list.append(el("p",{class:"cw-muted",text:entries.length+" aktivitas terbaru • Maksimal 100 catatan"}));
        entries.forEach(entry=>{
          const card=el("article",{class:"cw-card cw-audit-item"});
          const top=el("div",{class:"cw-audit-meta"});
          const date=entry&&entry.at?new Date(entry.at):null;
          const validDate=date&&Number.isFinite(date.getTime());
          top.append(el("time",{class:"cw-muted",text:validDate?date.toLocaleString("id-ID",{dateStyle:"medium",timeStyle:"short"}):"Waktu tidak tersedia"}));
          card.append(top,el("strong",{text:auditActionLabel(entry&&entry.action)}),el("p",{class:"cw-muted",text:"Pelaksana: "+String(entry&&entry.actor||"Tidak tercatat").slice(0,120)}));
          list.append(card);
        });
      }catch(error){
        if(selected&&selected.clientId===requestedClientId)list.replaceChildren(el("div",{class:"cw-card cw-audit-error",role:"alert",text:"Riwayat aktivitas gagal dimuat: "+(error.message||"Terjadi kesalahan.")}));
      }finally{refresh.disabled=false;}
    }
    async function openClient(id){
      try {
        const d=await request("/api/clients/"+encodeURIComponent(id));
        selected=d.record;
        selected.aiAssessments=selected.aiAssessments||{};
        selected.aiAssessmentErrors={};
        for(const [sessionKey,submission] of Object.entries(selected.questionnaires||{})){
          if(!submission||submission.completed!==true)continue;
          const requestKey=selected.clientId+":"+sessionKey;
          try{
            let pending=inFlightRequests.get(requestKey);
            if(!pending){
              pending=request("/api/ai-clinical-assistant",{
                method:"POST",
                headers:{"Content-Type":"application/json"},
                body:JSON.stringify({action:"ensure",clientId:selected.clientId,sessionKey,instrumentContext:assessmentContext(sessionKey)})
              });
              inFlightRequests.set(requestKey,pending);
              pending.finally(()=>{if(inFlightRequests.get(requestKey)===pending)inFlightRequests.delete(requestKey);});
            }
            const result=await pending;
            if(result.draft && selected && selected.clientId===d.record.clientId)selected.aiAssessments[sessionKey]=result.draft;
          }catch(error){
            if(selected && selected.clientId===d.record.clientId)selected.aiAssessmentErrors[sessionKey]=error.message||"Analisis AI belum dapat dibuat.";
          }
        }
        renderDetail();
        status("Profil klien dimuat. Analisis AI sesi yang selesai diperbarui otomatis bila persetujuan pemrosesan tersedia.");
      }catch(e){status(e.message);}
    }
    function assessmentContext(sessionKey){
      const ids=(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[sessionKey])?SESSION_CONFIG[sessionKey].instruments:[];
      return ids.map(id=>{
        const inst=typeof INSTRUMENTS!=="undefined"?INSTRUMENTS[id]:null;
        if(!inst)return null;
        return{id,title:inst.title||id,items:(inst.items||[]).map((item,index)=>({question:typeof item==="string"?item:(item.text||item.question||("Butir "+(index+1)))}))};
      }).filter(Boolean);
    }
    const AI_ASSESSMENT_SECTIONS=[
      {title:"Hasil Skoring",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:1[.)]\s*)?(?:\*\*)?HASIL\s+SKORING(?:\*\*)?\s*[:：—-]?\s*/i},
      {title:"Interpretasi Skor terhadap Norma & Batasan Klinis",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:2[.)]\s*)?(?:\*\*)?INTERPRETASI\s+SKOR\s+TERHADAP\s+NORMA\s*(?:&|DAN)\s*BATASAN\s+KLINIS(?:\*\*)?\s*[:：—-]?\s*/i},
      {title:"Evaluasi Validitas Protokol & Kualitas Respons",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:3[.)]\s*)?(?:\*\*)?EVALUASI\s+VALIDITAS\s+PROTOKOL\s*(?:&|DAN)\s*KUALITAS\s+RESPONS(?:\*\*)?\s*[:：—-]?\s*/i},
      {title:"Validitas Silang (Triangulasi Data)",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:4[.)]\s*)?(?:\*\*)?VALIDITAS\s+SILANG\s*\(TRIANGULASI\s+DATA\)(?:\*\*)?\s*[:：—-]?\s*/i},
      {title:"Formulasi Kasus (Case Conceptualization)",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:5[.)]\s*)?(?:\*\*)?FORMULASI\s+KASUS\s*\(CASE\s+CONCEPTUALIZATION\)(?:\*\*)?\s*[:：—-]?\s*/i},
      {title:"Rumusan Masalah Klinis & Rencana Tindak Lanjut",pattern:/(?:^|\n)\s*(?:#{1,4}\s*)?(?:\*\*)?\s*(?:6[.)]\s*)?(?:\*\*)?RUMUSAN\s+MASALAH\s+KLINIS\s*(?:&|DAN)\s*RENCANA\s+TINDAK\s+LANJUT(?:\*\*)?\s*[:：—-]?\s*/i}
    ];
    function splitAiAssessment(content){
      const text=String(content||"").replace(/\r/g,"");
      const hits=[];
      AI_ASSESSMENT_SECTIONS.forEach((section,index)=>{
        const match=section.pattern.exec(text);
        if(match)hits.push({index,start:match.index,end:match.index+match[0].length});
      });
      hits.sort((a,b)=>a.start-b.start);
      const result=AI_ASSESSMENT_SECTIONS.map(()=> "");
      if(!hits.length){result[0]=text.trim();return result;}
      hits.forEach((hit,i)=>{
        const next=hits[i+1];
        result[hit.index]=text.slice(hit.end,next?next.start:text.length).trim();
      });
      return result;
    }
    function renderDetail(){const r=selected;if(!r)return;const grid=root.querySelector(".cw-grid");if(grid)grid.classList.add("cw-focus-detail");const box=$("cw-detail");box.replaceChildren();const head=el("div",{style:"display:flex;align-items:center;gap:12px;flex-wrap:wrap"});const back=el("button",{type:"button",class:"cw-back-list",text:"← Daftar Klien"});back.addEventListener("click",()=>{selected=null;renderList();box.replaceChildren(el("p",{class:"cw-muted",text:"Pilih klien untuk melihat profil dan catatan klinis."}));});box.append(back);const title=el("div",{style:"flex:1;min-width:150px"});title.append(el("h3",{text:r.identity.fullName||"Klien"}),el("p",{class:"cw-muted",text:r.clientId+" • Sesi aktif "+(r.currentSession||1)}));head.append(title);const photoFrame=el("label",{class:"cw-photo-frame",title:"Klik bingkai untuk mengunggah atau mengganti foto klien"});const photo=el("img",{class:"cw-avatar",alt:"Foto klien; klik untuk mengunggah"});if(r.examinerPhoto?.dataUrl)photo.src=r.examinerPhoto.dataUrl;else photo.classList.add("hidden");const photoPlaceholder=el("span",{class:"cw-muted",text:"＋ Foto klien"});photoPlaceholder.style.cssText="font-size:11px;font-weight:700";photoPlaceholder.hidden=Boolean(r.examinerPhoto?.dataUrl);const upload=el("input",{type:"file",accept:"image/jpeg,image/png,image/webp","aria-label":"Unggah foto klien"});upload.style.cssText="position:absolute;width:1px;height:1px;opacity:0";upload.addEventListener("change",uploadPhoto);photoFrame.append(photo,photoPlaceholder,el("span",{class:"cw-photo-hint",text:"Klik untuk unggah"}),upload);head.append(photoFrame);box.append(head);
      const tabs=el("div",{class:"cw-tabs","role":"tablist"});["Identitas","Hasil Asesmen","Wawancara & Intervensi","Rekam Klinis","Riwayat Aktivitas"].forEach((label,i)=>{const b=el("button",{type:"button",class:"cw-tab cw-soft","aria-selected":String(i===0)});b.dataset.tab=["identity","questionnaire","history","soap","audit"][i];b.textContent=label;b.addEventListener("click",()=>switchTab(b.dataset.tab));tabs.append(b);});box.append(tabs);
      const panels=el("div",{});["identity","questionnaire","history","soap","audit"].forEach((name,i)=>{const p=el("div",{class:"cw-panel",id:"cw-panel-"+name});p.hidden=i!==0;panels.append(p);});box.append(panels);
      const ident=$("cw-panel-identity");ident.append(field("Nama lengkap","cw-name",r.identity.fullName),field("Usia otomatis dari sesi 1","cw-age",r.identity.age||"Belum tercatat"),field("Jenis kelamin otomatis dari sesi 1","cw-gender",r.identity.gender||"Belum tercatat"),field("Keluhan utama","cw-complaint",r.identity.chiefComplaint||"",true),el("p",{class:"cw-muted",text:"Usia dan jenis kelamin bersumber dari identitas yang klien isi pada kuisioner sesi 1. Konselor tidak perlu mengisi ulang. Status persetujuan: "+(r.identity.informedConsent?.signed?"Tercatat":"Belum tercatat")}));$("cw-age").readOnly=true;$("cw-gender").readOnly=true;
      const q=$("cw-panel-questionnaire");
      Object.entries(r.questionnaires||{}).forEach(([sessionKey,v])=>{
        const d=el("details",{});d.open=true;
        const assessment=(r.aiAssessments||{})[sessionKey];
        d.append(el("summary",{text:sessionKey.toUpperCase()+" • "+(v.completed?"Selesai":"Draf")+" • "+(v.savedAt?new Date(v.savedAt).toLocaleDateString("id-ID"):"")}));
        const scoreWrap=el("div",{class:"cw-card",style:"margin:8px 0"});
        scoreWrap.append(el("strong",{text:"Hasil skoring instrumen"}));
        let scoreCount=0;
        const ids=(typeof SESSION_CONFIG!=="undefined"&&SESSION_CONFIG[sessionKey])?SESSION_CONFIG[sessionKey].instruments:[];
        ids.forEach(id=>{
          const inst=typeof INSTRUMENTS!=="undefined"?INSTRUMENTS[id]:null,values=(v.answers||{})[id];
          if(!inst||typeof inst.score!=="function"||!Array.isArray(values))return;
          const complete=inst.type==="dual-parent"
            ? values.length===inst.items.length&&values.every(x=>x&&typeof x.ibu==="number"&&typeof x.ayah==="number")
            : values.length===inst.items.length&&values.every(x=>typeof x==="number"&&Number.isFinite(x));
          if(!complete)return;
          try{
            const score=inst.type==="bullying"?inst.score(values,v.bullyingContextAnswers||[]):inst.score(values);
            scoreWrap.append(el("p",{class:"cw-muted",text:(inst.shortName||id)+": "+(score.display||"Skor tersedia")+" • "+(score.level||"Deskriptif")}));
            scoreCount++;
          }catch(_){}
        });
        if(!scoreCount)scoreWrap.append(el("p",{class:"cw-muted",text:"Belum ada skor lengkap yang dapat dihitung untuk sesi ini."}));
        d.append(scoreWrap);
        if(v.completed){
          const aiHead=el("div",{class:"cw-ai-head"});
          const aiMeta=el("div",{});
          aiMeta.append(el("strong",{text:"Analisis Klinis • APA & PDKJI"}),el("p",{class:"cw-muted",text:assessment?"Belum disahkan • Wajib ditinjau dan disahkan konselor.":(r.aiAssessmentErrors||{})[sessionKey]||"Analisis otomatis menunggu persetujuan Gemini yang tercatat."}));
          const regenerate=el("button",{type:"button",class:"cw-primary",text:"Analisis Ulang"});
          regenerate.addEventListener("click",async()=>{
            regenerate.disabled=true;regenerate.textContent="Menganalisis...";
            try{
              const result=await request("/api/ai-clinical-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"generate",clientId:r.clientId,sessionKey,instrumentContext:assessmentContext(sessionKey)})});
              r.aiAssessments=r.aiAssessments||{};r.aiAssessments[sessionKey]=result.draft;renderDetail();
            }catch(error){aiMeta.append(el("p",{class:"cw-muted",text:"Analisis ulang gagal: "+error.message}));regenerate.disabled=false;regenerate.textContent="Analisis Ulang";}
          });
          aiHead.append(aiMeta,regenerate);d.append(aiHead);
          const sectionWrap=el("div",{class:"cw-ai-sections"});
          const sectionKeys=["scoringResult","normAndCutoffInterpretation","protocolValidityEvaluation","crossValidationTriangulation","caseConceptualization","clinicalIssuesAndFollowUp"];
          const legacy=assessment&&!assessment.sections?splitAiAssessment(assessment.content||""):null;
          AI_ASSESSMENT_SECTIONS.forEach((section,index)=>{
            const key=sectionKeys[index];
            const card=el("section",{class:"cw-card cw-ai-section"});
            card.append(el("h4",{text:(index+1)+". "+section.title}));
            const editor=el("textarea",{class:"cw-ai-editor","aria-label":section.title});
            editor.rows=6;
            editor.value=assessment&&assessment.sections&&typeof assessment.sections[key]==="string"?assessment.sections[key]:(legacy?legacy[index]:"");
            editor.style.height="auto";editor.style.height=Math.max(150,editor.scrollHeight)+"px";
            editor.addEventListener("input",()=>{editor.style.height="auto";editor.style.height=Math.max(150,editor.scrollHeight)+"px";});
            const controls=el("div",{class:"cw-ai-head"});
            const saveStatus=el("span",{class:"cw-ai-status",text:assessment&&assessment.updatedAt?"Revisi terakhir: "+new Date(assessment.updatedAt).toLocaleString("id-ID"):"Draf dapat direvisi oleh konselor."});
            const save=el("button",{type:"button",class:"cw-ai-save",text:"Simpan Revisi"});
            save.addEventListener("click",async()=>{
              save.disabled=true;save.textContent="Menyimpan...";
              try{
                const result=await request("/api/ai-clinical-assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save-section",clientId:r.clientId,sessionKey,sectionKey:key,content:editor.value})});
                r.aiAssessments=r.aiAssessments||{};r.aiAssessments[sessionKey]=result.draft;
                saveStatus.textContent="Tersimpan di server • "+new Date(result.savedAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"});
              }catch(error){saveStatus.textContent="Gagal menyimpan: "+error.message;}
              finally{save.disabled=false;save.textContent="Simpan Revisi";}
            });
            controls.append(saveStatus,save);card.append(editor,controls);sectionWrap.append(card);
          });
          d.append(sectionWrap);
        }else{
          const issue=(r.aiAssessmentErrors||{})[sessionKey];
          const message=issue
            ? "Analisis AI belum dapat ditampilkan: "+issue
            : v.completed
              ? "Analisis AI sedang menunggu proses otomatis. Muat ulang detail klien untuk memeriksa hasil terbaru."
              : "Analisis AI akan diproses otomatis setelah klien menyelesaikan sesi ini dan persetujuan khusus pemrosesan AI terdokumentasi.";
          d.append(el("p",{class:"cw-muted",text:message}));
        }
        q.append(d);
      });
      const history=$("cw-panel-history");(r.sessions||[]).forEach(s=>{const d=el("article",{class:"cw-card",style:"margin:8px 0"});d.append(el("strong",{text:(s.label||"Sesi "+s.sessionNumber)+" • "+(s.date||"")}),el("p",{class:"cw-muted",text:"Wawancara: "+(s.interviewHistory||"-")}),el("p",{class:"cw-muted",text:"Intervensi: "+(s.interventionHistory||"-")}));history.append(d);});
      const soap=$("cw-panel-soap");const current=(r.sessions||[]).find(s=>s.sessionNumber===r.currentSession)||{};const draft=current.clinicalDraft||{};const form=el("form",{});form.append(field("Nomor sesi","cw-session",r.currentSession||1),field("Judul sesi","cw-label",current.label||""),field("Tanggal (YYYY-MM-DD)","cw-date",current.date||new Date().toISOString().slice(0,10)),field("Riwayat wawancara","cw-interview",current.interviewHistory||"",true),field("Riwayat intervensi","cw-intervention",current.interventionHistory||"",true));["S","O","A","P"].forEach(k=>form.append(field(({S:"S — Subjective",O:"O — Objective",A:"A — Assessment",P:"P — Plan"})[k],"cw-soap-"+k,draft.soap?.[k]||"",true)));const save=el("button",{type:"submit",class:"cw-primary",text:"Simpan Catatan Sesi"});form.append(save);form.addEventListener("submit",saveSession);soap.append(form);
      const actions=el("div",{class:"cw-action-row"});const next=el("button",{type:"button",class:"cw-primary",text:"Lanjut Proses Rekam Klien"});next.addEventListener("click",()=>{switchTab("soap");soap.scrollIntoView({behavior:"smooth",block:"start"});$("cw-session").focus();});const remove=el("button",{type:"button",class:"cw-danger",text:"Hapus Klien"});remove.addEventListener("click",async()=>{if(!selected||!window.confirm("Hapus permanen seluruh data klien, jawaban asesmen, foto, rekam klinis, dan hasil analisis? Tindakan ini tidak dapat dibatalkan."))return;remove.disabled=true;remove.textContent="Menghapus…";try{await request("/api/client?clientId="+encodeURIComponent(selected.clientId),{method:"DELETE"});selected=null;await loadList();box.replaceChildren(el("p",{class:"cw-muted",text:"Data klien berhasil dihapus."}));status("Seluruh data klien berhasil dihapus.");}catch(error){remove.disabled=false;remove.textContent="Hapus Klien";status(error.message);}});actions.append(next,remove);box.append(actions);
    }
    async function saveSession(e){e.preventDefault();if(!selected)return;const n=Number($("cw-session").value);const payload={label:$("cw-label").value,date:$("cw-date").value,interviewHistory:$("cw-interview").value,interventionHistory:$("cw-intervention").value,clinicalDraft:{status:"DRAF_TINJAUAN_KONSELOR",soap:{S:$("cw-soap-S").value,O:$("cw-soap-O").value,A:$("cw-soap-A").value,P:$("cw-soap-P").value}}};try{await request("/api/clients/"+encodeURIComponent(selected.clientId)+"/sessions/"+n,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});await openClient(selected.clientId);status("Catatan sesi tersimpan sebagai draf tinjauan konselor.");}catch(err){status(err.message);}}
    async function uploadPhoto(e){const file=e.target.files?.[0];if(!file||!selected)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)){status("Format foto tidak didukung.");return;}try{const data=await new Promise((resolve,reject)=>{const img=new Image(),reader=new FileReader();reader.onerror=reject;reader.onload=()=>{img.onload=()=>{const scale=Math.min(1,320/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL("image/jpeg",.76));};img.onerror=reject;img.src=reader.result;};reader.readAsDataURL(file);});await request("/api/clients/"+encodeURIComponent(selected.clientId)+"/photo",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({photoDataUrl:data})});await openClient(selected.clientId);}catch(err){status(err.message);}}
    $("cw-unlock").addEventListener("click",openWorkspace);$("cw-lock").addEventListener("click",lock);$("cw-search").addEventListener("input",renderList);$("cw-refresh").addEventListener("click",loadList);window.addEventListener("clinical:open-client",event=>{const id=event.detail&&event.detail.clientId;if(id&&unlocked())openClient(id);});
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&unlocked())lock();});window.addEventListener("pagehide",lock);loadList();
  }
  function boot(){const panel=document.getElementById("clinician-report-panel");if(!panel)return;const observer=new MutationObserver(()=>{const authBox=document.getElementById("clinician-auth-box");const reportPanel=document.getElementById("clinician-report-panel");const authenticated=!!(sessionStorage.getItem("asesmen_counselor_token")&&authBox?.classList.contains("hidden")&&reportPanel&&!reportPanel.classList.contains("hidden"));const workspace=document.getElementById("clinical-workspace");if(authenticated&&!workspace)start();if(!authenticated&&workspace)workspace.remove();});observer.observe(panel,{subtree:true,attributes:true,attributeFilter:["class","style"]});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});if(sessionStorage.getItem("asesmen_counselor_token")&&document.getElementById("clinician-auth-box")?.classList.contains("hidden")&&!document.getElementById("clinician-report-panel")?.classList.contains("hidden"))start();}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();