(function () {
  "use strict";
  const css = `
  #clinical-workspace{margin-top:1.25rem;color:#172b43}
  #clinical-workspace .cw-card{background:rgba(255,255,255,.72);backdrop-filter:blur(15px);-webkit-backdrop-filter:blur(15px);border:1px solid rgba(100,149,237,.25);border-radius:20px;padding:16px;box-shadow:0 12px 28px rgba(100,149,237,.10)}
  #clinical-workspace .cw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px}
  #clinical-workspace input,#clinical-workspace textarea,#clinical-workspace select{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:9px;background:rgba(255,255,255,.85);font:inherit;font-size:13px}
  #clinical-workspace textarea{min-height:90px;resize:vertical}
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
  #clinical-workspace .cw-avatar{width:72px;height:72px;object-fit:cover;border-radius:18px;background:#e2e8f0}
  @media(max-width:520px){#clinical-workspace .cw-grid{grid-template-columns:1fr}}
  `;
  function el(tag, attrs, content) {
    const node=document.createElement(tag);
    Object.entries(attrs||{}).forEach(([k,v])=>{if(k==="class")node.className=v;else if(k==="text")node.textContent=v;else node.setAttribute(k,v);});
    if(content!==undefined)node.textContent=content;
    return node;
  }
  function start() {
    const host=document.getElementById("clinician-main-content");
    if(!host||document.getElementById("clinical-workspace"))return;
    const style=el("style",{});style.textContent=css;document.head.appendChild(style);
    const root=el("section",{id:"clinical-workspace","aria-label":"Daftar dan rekam klinis klien"});
    root.innerHTML=`
      <div class="cw-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div><div class="cw-muted" style="color:#6495ED;font-weight:800;letter-spacing:.08em">RUANG KERJA KLINIS</div><h2 style="font-size:18px;font-weight:800;margin:3px 0">Daftar Klien &amp; Rekam Klinis</h2><p class="cw-muted">Data identitas dan catatan klinis hanya tampil setelah autentikasi konselor dan PIN.</p></div>
          <button id="cw-lock" class="cw-soft" type="button">🔒 Kunci Cepat</button>
        </div>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><input id="cw-search" type="search" placeholder="Cari ID / nama klien" style="flex:1;min-width:180px"><button id="cw-refresh" class="cw-soft" type="button">Muat ulang</button><button id="cw-unlock" class="cw-primary" type="button">Buka dengan PIN</button></div>
        <p id="cw-status" class="cw-muted" role="status" style="margin-top:9px">Akses rekam klinis terkunci.</p>
      </div>
      <div class="cw-grid" style="margin-top:12px">
        <div class="cw-card"><h3 style="font-weight:800">Daftar Klien</h3><div id="cw-list" aria-live="polite"></div></div>
        <div class="cw-card" id="cw-detail"><p class="cw-muted">Pilih klien setelah PIN dibuka untuk melihat profil dan catatan klinis.</p></div>
      </div>
      <div id="cw-pin-modal" class="cw-card" hidden style="position:fixed;z-index:99999;inset:20% 18px auto;margin:auto;max-width:360px;box-shadow:0 20px 60px #0f172a55">
        <h3 style="font-weight:800">Verifikasi PIN Konselor</h3><p class="cw-muted">Akses aktif selama 30 menit atau sampai dikunci.</p>
        <input id="cw-pin" type="password" inputmode="numeric" maxlength="8" autocomplete="off" placeholder="PIN 4–8 digit" style="margin:12px 0">
        <p id="cw-pin-error" role="alert" class="cw-muted"></p><div style="display:flex;gap:8px;justify-content:flex-end"><button id="cw-cancel" class="cw-soft" type="button">Batal</button><button id="cw-verify" class="cw-primary" type="button">Buka Akses</button></div>
      </div>`;
    host.appendChild(root);
    const $=id=>root.querySelector("#"+id);
    let clients=[], selected=null, unlockToken="", expiresAt=0, filter="";
    const counselorToken=()=>{try{return sessionStorage.getItem("asesmen_counselor_token")||""}catch(_){return""}};
    const headers=()=>({"Authorization":"Bearer "+counselorToken(),"X-Clinical-Unlock":unlockToken});
    const unlocked=()=>Boolean(unlockToken&&Date.now()<expiresAt);
    const status=(s)=>$("cw-status").textContent=s;
    function lock(){unlockToken="";expiresAt=0;selected=null;clients=[];$("cw-detail").textContent="Akses terkunci. Buka dengan PIN untuk melihat data.";renderList();status("Akses rekam klinis terkunci.");}
    function showPin(){$("cw-pin-modal").hidden=false;$("cw-pin").value="";$("cw-pin-error").textContent="";$("cw-pin").focus();}
    async function request(url,opts={}){const r=await fetch(url,{...opts,headers:{...headers(),...(opts.headers||{})},cache:"no-store"});const d=await r.json().catch(()=>({}));if(r.status===401&&/login konselor/i.test(d.message||"")){lock();throw Error("Sesi login konselor berakhir. Silakan login kembali.");}if(r.status===423||d.locked){lock();throw Error(d.message||"Akses terkunci.");}if(!r.ok||!d.ok)throw Error(d.message||"Permintaan gagal.");return d;}
    async function loadList(){if(!unlocked()){clients=[];renderList();status("Daftar klien terkunci. Masukkan PIN untuk memuat identitas klien.");return;}try{const d=await request("/api/clients");clients=d.clients||[];renderList();status("Menampilkan "+clients.length+" klien.");}catch(e){status(e.message);}}
    function renderList(){const list=$("cw-list");list.replaceChildren();const q=$("cw-search").value.trim().toLowerCase();const rows=clients.filter(c=>(c.clientId+" "+(c.clientName||"")+" "+(c.sessions||[]).join(" ")).toLowerCase().includes(q));if(!rows.length){list.append(el("p",{class:"cw-muted",text:"Tidak ada klien yang cocok."}));return;}rows.forEach(c=>{const b=el("button",{type:"button",class:"cw-client"});const left=el("span",{});left.append(el("strong",{text:unlocked()?(c.clientName||"Klien"):"Klien • "+String(c.clientId).slice(-6)}),el("span",{class:"cw-muted",text:c.clientId}));b.append(left,el("span",{class:"cw-muted",text:(c.sessionCount||0)+" sesi"}));b.addEventListener("click",()=>{if(!unlocked()){showPin();return;}openClient(c.clientId);});list.append(b);});}
    const field=(label,id,value="",multiline=false)=>{const wrap=el("label",{class:"cw-row"});wrap.append(el("span",{class:"cw-muted",text:label}));const input=el(multiline?"textarea":"input",{id});input.value=value||"";wrap.append(input);return wrap;};
    function switchTab(name){root.querySelectorAll(".cw-tab").forEach(b=>b.setAttribute("aria-selected",String(b.dataset.tab===name)));root.querySelectorAll(".cw-panel").forEach(p=>p.hidden=p.id!=="cw-panel-"+name);}
    async function openClient(id){try{const d=await request("/api/clients/"+encodeURIComponent(id));selected=d.record;renderDetail();status("Profil klien dimuat. Data hanya berada di sesi konselor yang terbuka.");}catch(e){status(e.message);}}
    function renderDetail(){const r=selected;if(!r)return;const box=$("cw-detail");box.replaceChildren();const head=el("div",{});head.append(el("h3",{text:r.identity.fullName||"Klien"}),el("p",{class:"cw-muted",text:r.clientId+" • Sesi aktif "+(r.currentSession||1)}));const photo=el("img",{class:"cw-avatar",alt:"Foto klien khusus pemeriksa"});photo.src=r.examinerPhoto?.dataUrl||"";head.append(photo);const upload=el("input",{type:"file",accept:"image/jpeg,image/png,image/webp","aria-label":"Unggah foto khusus pemeriksa"});upload.addEventListener("change",uploadPhoto);head.append(upload);box.append(head);
      const tabs=el("div",{class:"cw-tabs","role":"tablist"});["Identitas","Hasil Kuesioner","Wawancara & Intervensi","Rekam Klinis"].forEach((label,i)=>{const b=el("button",{type:"button",class:"cw-tab cw-soft","aria-selected":String(i===0)});b.dataset.tab=["identity","questionnaire","history","soap"][i];b.textContent=label;b.addEventListener("click",()=>switchTab(b.dataset.tab));tabs.append(b);});box.append(tabs);
      const panels=el("div",{});["identity","questionnaire","history","soap"].forEach((name,i)=>{const p=el("div",{class:"cw-panel",id:"cw-panel-"+name});p.hidden=i!==0;panels.append(p);});box.append(panels);
      const ident=$("cw-panel-identity");ident.append(field("Nama lengkap","cw-name",r.identity.fullName),field("Usia","cw-age",r.identity.age||""),field("Jenis kelamin (sesuai data yang dicatat)","cw-gender",r.identity.gender||""),field("Keluhan utama","cw-complaint",r.identity.chiefComplaint||"",true),el("p",{class:"cw-muted",text:"Status persetujuan: "+(r.identity.informedConsent?.signed?"Tercatat":"Belum tercatat")}));
      const q=$("cw-panel-questionnaire");Object.entries(r.questionnaires||{}).forEach(([s,v])=>{const d=el("details",{});d.append(el("summary",{text:s.toUpperCase()+" • "+(v.completed?"Selesai":"Draf")}));d.append(el("pre",{class:"cw-muted",text:JSON.stringify(v.answers||{},null,2)}));q.append(d);});
      const history=$("cw-panel-history");(r.sessions||[]).forEach(s=>{const d=el("article",{class:"cw-card",style:"margin:8px 0"});d.append(el("strong",{text:(s.label||"Sesi "+s.sessionNumber)+" • "+(s.date||"")}),el("p",{class:"cw-muted",text:"Wawancara: "+(s.interviewHistory||"-")}),el("p",{class:"cw-muted",text:"Intervensi: "+(s.interventionHistory||"-")}));history.append(d);});
      const soap=$("cw-panel-soap");const current=(r.sessions||[]).find(s=>s.sessionNumber===r.currentSession)||{};const draft=current.clinicalDraft||{};const form=el("form",{});form.append(field("Nomor sesi","cw-session",r.currentSession||1),field("Judul sesi","cw-label",current.label||""),field("Tanggal (YYYY-MM-DD)","cw-date",current.date||new Date().toISOString().slice(0,10)),field("Riwayat wawancara","cw-interview",current.interviewHistory||"",true),field("Riwayat intervensi","cw-intervention",current.interventionHistory||"",true));["S","O","A","P"].forEach(k=>form.append(field(({S:"S — Subjective",O:"O — Objective",A:"A — Assessment",P:"P — Plan"})[k],"cw-soap-"+k,draft.soap?.[k]||"",true)));const save=el("button",{type:"submit",class:"cw-primary",text:"Simpan Catatan Sesi"});form.append(save);form.addEventListener("submit",saveSession);soap.append(form);
    }
    async function saveSession(e){e.preventDefault();if(!selected)return;const n=Number($("cw-session").value);const payload={label:$("cw-label").value,date:$("cw-date").value,interviewHistory:$("cw-interview").value,interventionHistory:$("cw-intervention").value,clinicalDraft:{status:"DRAF_TINJAUAN_KONSELOR",soap:{S:$("cw-soap-S").value,O:$("cw-soap-O").value,A:$("cw-soap-A").value,P:$("cw-soap-P").value}}};try{await request("/api/clients/"+encodeURIComponent(selected.clientId)+"/sessions/"+n,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});await openClient(selected.clientId);status("Catatan sesi tersimpan sebagai draf tinjauan konselor.");}catch(err){status(err.message);}}
    async function uploadPhoto(e){const file=e.target.files?.[0];if(!file||!selected)return;if(!["image/jpeg","image/png","image/webp"].includes(file.type)){status("Format foto tidak didukung.");return;}try{const data=await new Promise((resolve,reject)=>{const img=new Image(),reader=new FileReader();reader.onerror=reject;reader.onload=()=>{img.onload=()=>{const scale=Math.min(1,320/Math.max(img.width,img.height));const c=document.createElement("canvas");c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);resolve(c.toDataURL("image/jpeg",.76));};img.onerror=reject;img.src=reader.result;};reader.readAsDataURL(file);});await request("/api/clients/"+encodeURIComponent(selected.clientId)+"/photo",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({photoDataUrl:data})});await openClient(selected.clientId);}catch(err){status(err.message);}}
    $("cw-unlock").addEventListener("click",showPin);$("cw-cancel").addEventListener("click",()=>$("cw-pin-modal").hidden=true);$("cw-lock").addEventListener("click",lock);$("cw-search").addEventListener("input",renderList);$("cw-refresh").addEventListener("click",loadList);
    $("cw-verify").addEventListener("click",async()=>{const btn=$("cw-verify");btn.disabled=true;try{const r=await fetch("/api/verify-pin",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+counselorToken()},body:JSON.stringify({pin:$("cw-pin").value})});const d=await r.json();if(!r.ok||!d.ok)throw Error(d.message||"Verifikasi PIN gagal.");unlockToken=d.unlockToken;expiresAt=d.expiresAt;$("cw-pin-modal").hidden=true;status("Akses terbuka selama 30 menit.");await loadList();}catch(e){$("cw-pin-error").textContent=e.message;}finally{btn.disabled=false;}});
    document.addEventListener("visibilitychange",()=>{if(document.hidden&&unlocked()&&Date.now()>=expiresAt)lock();});window.addEventListener("pagehide",lock);loadList();
  }
  function boot(){const panel=document.getElementById("clinician-report-panel");if(!panel)return;const observer=new MutationObserver(()=>{const authBox=document.getElementById("clinician-auth-box");const reportPanel=document.getElementById("clinician-report-panel");const authenticated=!!(sessionStorage.getItem("asesmen_counselor_token")&&authBox?.classList.contains("hidden")&&reportPanel&&!reportPanel.classList.contains("hidden"));const workspace=document.getElementById("clinical-workspace");if(authenticated&&!workspace)start();if(!authenticated&&workspace)workspace.remove();});observer.observe(panel,{subtree:true,attributes:true,attributeFilter:["class","style"]});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:["class"]});if(sessionStorage.getItem("asesmen_counselor_token")&&document.getElementById("clinician-auth-box")?.classList.contains("hidden")&&!document.getElementById("clinician-report-panel")?.classList.contains("hidden"))start();}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
})();