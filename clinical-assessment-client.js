import { QUESTIONNAIRE_SCHEMA, getClinicalAssessmentRequiredItemIds, getClinicalAssessmentSessionsForAge } from "./clinical-assessment-schema.js";

const params = new URLSearchParams(location.search);
const clientId = String(params.get("client") || "").trim();
const code = String(params.get("code") || "").trim();
const accessToken = new URLSearchParams((location.hash || "").replace(/^#/, "")).get("access") || "";
const CONSENT_VERSION = "clinical-assessment-two-session-v2";
const SCALE_LABELS = QUESTIONNAIRE_SCHEMA.scale.labels;
let itemIds = [];
let selectedSessions = [];
const state = {
  deviceId:"",
  answers:{},
  safeModeActive:false,
  activeSession:0,
  busy:false,
  completed:false,
  saveTimer:0,
  lastSavedAt:null,
  signatureHasInk:false
};
const el = (id) => document.getElementById(id);

function updateConsentClientName() {
  const name=el("participant-name").value.trim().replace(/\s+/g," ");
  el("consent-client-name").textContent=name||"Nama Klien";
}
function resizeSignatureCanvas() {
  const canvas=el("consent-signature-pad");
  if(!canvas)return;
  const rect=canvas.getBoundingClientRect();
  if(!rect.width)return;
  const previous=state.signatureHasInk?canvas.toDataURL("image/png"):"";
  const ratio=Math.max(1,window.devicePixelRatio||1);
  canvas.width=Math.round(rect.width*ratio);
  canvas.height=Math.round(160*ratio);
  const ctx=canvas.getContext("2d");
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.lineWidth=2.4;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#142B4A";ctx.fillStyle="#142B4A";
  if(previous){
    const img=new Image();
    img.onload=()=>ctx.drawImage(img,0,0,rect.width,160);
    img.src=previous;
  }
}
function initializeSignaturePad() {
  const canvas=el("consent-signature-pad");
  if(!canvas||canvas.dataset.initialized==="true")return;
  canvas.dataset.initialized="true";
  const ctx=canvas.getContext("2d");
  let drawing=false;
  const point=event=>{
    const rect=canvas.getBoundingClientRect();
    return {x:event.clientX-rect.left,y:event.clientY-rect.top};
  };
  canvas.addEventListener("pointerdown",event=>{
    event.preventDefault();
    const p=point(event);
    drawing=true;
    if(canvas.setPointerCapture)canvas.setPointerCapture(event.pointerId);
    ctx.beginPath();ctx.arc(p.x,p.y,1.2,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(p.x,p.y);
    state.signatureHasInk=true;
    el("signature-status").textContent="Tanda tangan sudah dibuat.";
  });
  canvas.addEventListener("pointermove",event=>{
    if(!drawing)return;
    event.preventDefault();
    const p=point(event);ctx.lineTo(p.x,p.y);ctx.stroke();
    state.signatureHasInk=true;
    el("signature-status").textContent="Tanda tangan sudah dibuat.";
  });
  const stop=()=>{drawing=false;};
  canvas.addEventListener("pointerup",()=>{stop();scheduleSave();});
  canvas.addEventListener("pointercancel",stop);
  canvas.addEventListener("lostpointercapture",stop);
  const clear=el("btn-clear-signature");
  if(clear)clear.addEventListener("click",()=>{
    const rect=canvas.getBoundingClientRect();
    ctx.clearRect(0,0,rect.width,160);
    state.signatureHasInk=false;
    el("signature-status").textContent="Belum ada tanda tangan.";
    scheduleSave();
  });
  canvas._resizeSignaturePad=resizeSignatureCanvas;
  resizeSignatureCanvas();
  window.addEventListener("resize",resizeSignatureCanvas);
}
function restoreSignature(dataUrl) {
  if(!dataUrl||typeof dataUrl!=="string"||!dataUrl.startsWith("data:image/png;base64,"))return;
  const canvas=el("consent-signature-pad");
  if(!canvas)return;
  const img=new Image();
  img.onload=()=>{
    const ctx=canvas.getContext("2d");
    ctx.drawImage(img,0,0,canvas.getBoundingClientRect().width,160);
    state.signatureHasInk=true;
    el("signature-status").textContent="Tanda tangan tersimpan.";
  };
  img.src=dataUrl;
}
function captureSignature() {
  if(!state.signatureHasInk)throw new Error("Tanda tangan elektronik wajib dibubuhkan sebelum melanjutkan.");
  const source=el("consent-signature-pad");
  const target=document.createElement("canvas");
  target.width=512;target.height=128;
  const ctx=target.getContext("2d");
  if(!ctx)throw new Error("Tanda tangan elektronik belum dapat diproses.");
  ctx.fillStyle="#ffffff";ctx.fillRect(0,0,target.width,target.height);
  ctx.drawImage(source,0,0,target.width,target.height);
  const dataUrl=target.toDataURL("image/png");
  if(dataUrl.length>120000)throw new Error("Tanda tangan terlalu besar. Hapus lalu bubuhkan ulang.");
  return dataUrl;
}

function setStatus(id,message,type="") {
  const node=el(id); if(!node)return;
  node.textContent=message; node.className="status"+(type?" "+type:"");
}
function showError(message) {
  el("loading-panel").hidden=true;
  el("assessment-form").hidden=true;
  const panel=el("error-panel"); panel.hidden=false; panel.textContent=message;
}
function makeDeviceId() {
  const key="asesmen_assessment_device_"+clientId;
  try {
    const prior=localStorage.getItem(key)||"";
    if(/^[a-f0-9]{64}$/i.test(prior))return prior;
  } catch (_) {}
  if(!crypto || !crypto.getRandomValues) throw new Error("Perangkat ini tidak mendukung pembuatan identitas keamanan. Buka tautan melalui browser yang diperbarui.");
  const bytes=new Uint8Array(32); crypto.getRandomValues(bytes);
  const value=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  try { localStorage.setItem(key,value); } catch (_) {}
  return value;
}
async function api(path,method="GET",body=null) {
  const headers={Accept:"application/json","X-Clinical-Assessment-Token":accessToken,"X-Client-Device-ID":state.deviceId};
  const options={method,headers,cache:"no-store"};
  if(body!==null){headers["Content-Type"]="application/json";options.body=JSON.stringify(body);}
  const response=await fetch(path,options);
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw new Error(data.message||("Permintaan gagal (HTTP "+response.status+")."));
  return data;
}
function getConsentPayload() {
  return {
    accepted:el("privacy-consent").checked,
    version:CONSENT_VERSION,
    acceptedAt:new Date().toISOString(),
    clientName:el("participant-name").value.trim().replace(/\s+/g," "),
    signatureMethod:"touchscreen-or-pointer",
    signatureDataUrl:captureSignature()
  };
}
function identityIsValid(showFeedback=true) {
  const name=el("participant-name").value.trim().replace(/\s+/g," ");
  const age=Number(el("participant-age").value);
  if(name.length<3||name.length>160){if(showFeedback)setStatus("identity-status","Nama lengkap wajib diisi (3–160 karakter).","error");return false;}
  if(!Number.isInteger(age)||age<18||age>50){if(showFeedback)setStatus("identity-status","Kuesioner ini hanya untuk klien dewasa berusia 18–50 tahun. Riwayat masa kecil diisi secara retrospektif.","error");return false;}
  if(!el("privacy-consent").checked){if(showFeedback)setStatus("identity-status","Centang persetujuan yang mencantumkan nama Anda sebelum mengisi.","error");return false;}
  if(!state.signatureHasInk){if(showFeedback)setStatus("identity-status","Tanda tangan elektronik wajib dibubuhkan sebelum mengisi.","error");return false;}
  setStatus("identity-status","Persetujuan tercatat pada sesi ini.","success");
  return true;
}
function renderQuestionnaire() {
  const age = Number(el("participant-age").value);
  const host = el("questionnaire-content");
  host.replaceChildren();
  selectedSessions = Number.isInteger(age) ? getClinicalAssessmentSessionsForAge(age) : [];
  itemIds = Number.isInteger(age) ? getClinicalAssessmentRequiredItemIds(age) : [];
  const tabs = document.querySelector(".tabs");
  tabs.replaceChildren();
  if (!selectedSessions.length) {
    const note = document.createElement("p");
    note.className = "small";
    note.textContent = "Masukkan usia 18–50 tahun untuk menampilkan sesi asesmen yang sesuai.";
    host.appendChild(note);
    tabs.hidden = true;
    updateProgress();
    updateCriticalNote();
    return;
  }
  tabs.hidden = false;
  state.activeSession = Math.max(0,Math.min(state.activeSession,selectedSessions.length-1));
  selectedSessions.forEach((session,index) => {
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "tab";
    tab.dataset.sessionTab = String(index);
    tab.setAttribute("aria-selected",String(index === state.activeSession));
    tab.textContent = session.session_key === "sesi1" ? "1. Masa Kecil" : "2. Dewasa";
    tab.addEventListener("click",() => {
      state.activeSession = index;
      host.querySelectorAll("[data-session-panel]").forEach(panel => {
        panel.hidden = Number(panel.dataset.sessionPanel) !== state.activeSession;
      });
      tabs.querySelectorAll("[data-session-tab]").forEach(button => {
        button.setAttribute("aria-selected",String(button === tab));
      });
    });
    tabs.appendChild(tab);
    const wrapper = document.createElement("section");
    wrapper.hidden = index !== state.activeSession;
    wrapper.dataset.sessionPanel = String(index);
    const sessionHeading = document.createElement("h2");
    sessionHeading.textContent = session.session_title;
    wrapper.appendChild(sessionHeading);
    session.domains.forEach(domain => {
      const block = document.createElement("section");
      block.className = "domain";
      const heading = document.createElement("h3");
      heading.textContent = domain.label;
      block.appendChild(heading);
      domain.items.forEach(item => {
        const row = document.createElement("div");
        row.className = "question";
        const question = document.createElement("p");
        question.className = "question-text";
        question.textContent = item.text;
        const prompt = document.createElement("p");
        prompt.className = "answer-prompt";
        prompt.textContent = "Pilih satu jawaban";
        const choices = document.createElement("div");
        choices.className = "choice-list";
        choices.setAttribute("role","radiogroup");
        choices.setAttribute("aria-label","Pilihan jawaban untuk " + item.text);
        for (let value = 0; value <= 3; value += 1) {
          const optionLabel = document.createElement("label");
          optionLabel.className = "choice-option";
          const input = document.createElement("input");
          input.type = "radio";
          input.name = "answer-" + item.id;
          input.id = "answer-" + item.id + "-" + value;
          input.value = String(value);
          input.checked = Number.isInteger(state.answers[item.id]) && state.answers[item.id] === value;
          const optionText = document.createElement("span");
          optionText.textContent = SCALE_LABELS[String(value)];
          input.addEventListener("change",() => {
            state.answers[item.id] = Number(input.value);
            updateProgress();
            updateCriticalNote();
            scheduleSave();
          });
          optionLabel.append(input,optionText);
          choices.appendChild(optionLabel);
        }
        row.append(question,prompt,choices);
        block.appendChild(row);
      });
      wrapper.appendChild(block);
    });
    host.appendChild(wrapper);
  });
  updateProgress();
  updateCriticalNote();
}
function updateProgress() {
  const count=Object.keys(state.answers).filter(id=>itemIds.includes(id)).length;
  el("progress-count").textContent=itemIds.length>0 && count===itemIds.length
    ? "Seluruh pertanyaan sudah dijawab."
    : "Lengkapi seluruh pertanyaan sebelum mengirim.";
  el("save-indicator").textContent=state.lastSavedAt?"Tersimpan "+new Date(state.lastSavedAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}):"Belum tersimpan";
  el("submit-assessment").disabled=state.busy||count!==itemIds.length;
}
function updateCriticalNote() {
  const critical=["SH_01","SI_01","SI_02","SI_03"].some(id=>itemIds.includes(id)&&state.answers[id]>=1);
  el("critical-note").classList.toggle("show",Boolean(critical));
}
function currentPayload(completed=false) {
  const relevantAnswers = {};
  itemIds.forEach(id => {
    if (Number.isInteger(state.answers[id])) relevantAnswers[id] = state.answers[id];
  });
  return {
    clientId,code,participantName:el("participant-name").value.trim().replace(/\s+/g," "),
    clientAge:Number(el("participant-age").value),consent:getConsentPayload(),
    safeModeActive:state.safeModeActive,answers:relevantAnswers,completed
  };
}
function scheduleSave() {
  if(state.completed||state.busy)return;
  if(!identityIsValid(false))return;
  if(state.saveTimer)clearTimeout(state.saveTimer);
  state.saveTimer=setTimeout(()=>saveDraft(false),900);
}
async function saveDraft(pause) {
  if(state.busy||state.completed)return;
  if(!identityIsValid(true)){setStatus("form-status","Lengkapi identitas dan persetujuan sebelum menyimpan jawaban.","error");return;}
  state.busy=true; updateProgress();
  setStatus("form-status",pause?"Menyimpan draf dan mengaktifkan Safe Mode...":"Menyimpan jawaban secara aman...");
  try {
    const data=await api("/api/clinical-assessment","POST",currentPayload(false));
    state.lastSavedAt=data.updatedAt||new Date().toISOString();
    if(pause){state.safeModeActive=true;setSafeModeButton();setStatus("form-status","Draf tersimpan. Safe Mode aktif; kamu dapat melanjutkan pengisian melalui tautan yang sama pada perangkat ini.","success");}
    else setStatus("form-status","Draf tersimpan secara aman. Kamu dapat melanjutkan pengisian nanti dari tautan yang sama pada perangkat ini.","success");
  } catch(error) {
    setStatus("form-status","Belum berhasil tersimpan: "+error.message+" Periksa koneksi dan coba kembali.","error");
  } finally {state.busy=false;updateProgress();}
}
function setSafeModeButton() {
  const button=el("save-pause");
  button.textContent=state.safeModeActive?"Safe Mode aktif • Simpan jeda":"Aktifkan Safe Mode & Simpan Jeda";
  button.setAttribute("aria-pressed",String(state.safeModeActive));
}
function showCompleted(data) {
  state.completed=true; el("loading-panel").hidden=true; el("assessment-form").hidden=true;
  const panel=el("completed-panel"); panel.hidden=false; panel.replaceChildren();
  const heading=document.createElement("h2"); heading.textContent="Jawaban berhasil dikirim";
  const message=document.createElement("p"); message.textContent="Terima kasih. Jawaban dua sesi telah diterima dan dikunci untuk ditinjau oleh pemeriksa.";
  const date=document.createElement("p"); date.className="small"; date.textContent="Waktu pengiriman: "+(data.submittedAt?new Date(data.submittedAt).toLocaleString("id-ID"):"tercatat oleh server");
  panel.append(heading,message,date);
  if(data.safetyFollowUpRequired){
    const notice=document.createElement("div");notice.className="critical show";
    notice.textContent="Jawaban memerlukan tinjauan keselamatan oleh pemeriksa. Jika saat ini kamu merasa tidak aman atau berisiko menyakiti diri, jangan menunggu balasan aplikasi: hubungi orang tepercaya dan cari bantuan langsung di layanan darurat atau fasilitas kesehatan terdekat.";
    panel.appendChild(notice);
  }
  const receipt=document.createElement("p");receipt.className="small";receipt.textContent="Nomor asesmen: "+(data.assessmentId||"tercatat");panel.appendChild(receipt);
}
async function init() {
  if(!clientId||!/^[A-Za-z0-9_-]{1,100}$/.test(clientId)||!code||!/^[A-Za-z0-9_-]{40,80}$/.test(code)||!/^[A-Za-z0-9_-]{40,80}$/.test(accessToken)){
    showError("Tautan asesmen tidak lengkap atau tidak valid. Minta tautan baru kepada konselor.");return;
  }
  try {
    state.deviceId=makeDeviceId();
    await api("/api/clinical-assessment/claim","POST",{clientId,code,deviceId:state.deviceId});
    const data=await api("/api/clinical-assessment?clientId="+encodeURIComponent(clientId)+"&code="+encodeURIComponent(code));
    el("loading-panel").hidden=true;
    if(data.status==="completed"){showCompleted({submittedAt:data.submittedAt,assessmentId:data.assessmentId});return;}
    let savedConsent=null;
    if(data.draft){
      el("participant-name").value=data.draft.participantName||"";
      el("participant-age").value=data.draft.clientAge||"";
      savedConsent=data.draft.consent||null;
      const currentConsent=Boolean(savedConsent&&savedConsent.version===CONSENT_VERSION&&savedConsent.accepted===true);
      el("privacy-consent").checked=currentConsent;
      state.answers=data.draft.answers||{};state.safeModeActive=Boolean(data.draft.safeModeActive);
      state.lastSavedAt=data.draft.updatedAt||null;
    }
    updateConsentClientName();renderQuestionnaire();setSafeModeButton();
    el("assessment-form").hidden=false;
    if(el("consent-signature-pad")._resizeSignaturePad)el("consent-signature-pad")._resizeSignaturePad();
    if(savedConsent&&savedConsent.version===CONSENT_VERSION&&savedConsent.accepted===true)restoreSignature(savedConsent.signatureDataUrl);
    if(data.status==="draft")setStatus("form-status","Draf sebelumnya berhasil dimuat. Jawaban tersimpan akan tetap tersedia pada tautan/perangkat terverifikasi ini.","success");
  } catch(error) {
    showError(error.message||"Tautan asesmen tidak dapat diverifikasi. Hubungi konselor untuk bantuan.");
  }
}
el("participant-age").addEventListener("input",()=>{renderQuestionnaire();scheduleSave();});
el("participant-name").addEventListener("input",()=>{updateConsentClientName();scheduleSave();});
el("privacy-consent").addEventListener("change",scheduleSave);
el("save-pause").addEventListener("click",async()=>{
  state.safeModeActive=!state.safeModeActive;setSafeModeButton();
  if(!identityIsValid(true)){state.safeModeActive=false;setSafeModeButton();return;}
  await saveDraft(true);
});
el("assessment-form").addEventListener("submit",async event=>{
  event.preventDefault();
  if(state.busy||state.completed)return;
  if(!identityIsValid(true)){setStatus("form-status","Lengkapi identitas dan persetujuan sebelum mengirim.","error");el("identity-card").scrollIntoView({behavior:"smooth"});return;}
  const missing=itemIds.filter(id=>!Number.isInteger(state.answers[id]));
  if(missing.length){setStatus("form-status","Masih ada "+missing.length+" butir yang belum dijawab. Lengkapi seluruh sesi terlebih dahulu.","error");return;}
  state.busy=true;updateProgress();el("submit-assessment").textContent="Mengirim...";
  try {
    if(state.saveTimer)clearTimeout(state.saveTimer);
    const data=await api("/api/clinical-assessment","POST",currentPayload(true));
    showCompleted({...data,assessmentId:params.get("assessment")||""});
  } catch(error) {
    setStatus("form-status","Pengiriman belum berhasil: "+error.message+" Jawaban tetap berada pada halaman ini; periksa koneksi lalu coba kembali.","error");
  } finally {
    state.busy=false;el("submit-assessment").textContent="Kirim Jawaban Lengkap";updateProgress();
  }
});
updateConsentClientName();
initializeSignaturePad();
init();
