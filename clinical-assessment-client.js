import { QUESTIONNAIRE_SCHEMA, getClinicalAssessmentRequiredItemIds, getClinicalAssessmentSessionsForAge } from "./clinical-assessment-schema.js";

const params = new URLSearchParams(location.search);
const clientId = String(params.get("client") || "").trim();
const code = String(params.get("code") || "").trim();
const accessToken = new URLSearchParams((location.hash || "").replace(/^#/, "")).get("access") || "";
const CONSENT_VERSION = "clinical-assessment-two-session-v1";
const SCALE_LABELS = QUESTIONNAIRE_SCHEMA.scale.labels;
let itemIds = [];\nlet selectedSessions = [];
const state = {
  deviceId:"",
  answers:{},
  safeModeActive:false,
  activeSession:0,
  busy:false,
  completed:false,
  saveTimer:0,
  lastSavedAt:null
};
const el = (id) => document.getElementById(id);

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
  const age=Number(el("participant-age").value);
  const minor=Number.isInteger(age)&&age<18;
  return {
    accepted:el("privacy-consent").checked,
    version:CONSENT_VERSION,
    acceptedAt:new Date().toISOString(),
    guardianConsent:minor&&el("guardian-consent").checked,
    guardianName:minor?el("guardian-name").value.trim():"",
    childAssent:minor&&el("child-assent").checked
  };
}
function identityIsValid(showFeedback=true) {
  const name=el("participant-name").value.trim().replace(/\s+/g," ");
  const age=Number(el("participant-age").value);
  if(name.length<3||name.length>160){if(showFeedback)setStatus("identity-status","Nama lengkap wajib diisi (3–160 karakter).","error");return false;}
  if(!Number.isInteger(age)||age<5||age>50){if(showFeedback)setStatus("identity-status","Instrumen ini dirancang untuk rentang usia 5–50 tahun.","error");return false;}
  if(!el("privacy-consent").checked){if(showFeedback)setStatus("identity-status","Persetujuan informasi dan privasi wajib diberikan sebelum mengisi.","error");return false;}
  if(age<18&&(el("guardian-name").value.trim().length<3||!el("guardian-consent").checked||!el("child-assent").checked)){
    if(showFeedback)setStatus("identity-status","Lengkapi nama dan persetujuan orang tua/wali serta assent anak.","error");return false;
  }
  setStatus("identity-status","Persetujuan tercatat pada sesi ini.","success");
  return true;
}
function setGuardianVisibility() {
  const age=Number(el("participant-age").value);
  el("guardian-fields").hidden=!(Number.isInteger(age)&&age<18);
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
    note.textContent = "Masukkan usia 5–50 tahun untuk menampilkan sesi asesmen yang sesuai.";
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
        const label = document.createElement("label");
        label.htmlFor = "answer-" + item.id;
        label.textContent = item.id + " • Pilih satu jawaban";
        const select = document.createElement("select");
        select.id = "answer-" + item.id;
        select.dataset.itemId = item.id;
        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Pilih jawaban";
        select.appendChild(placeholder);
        for (let value = 0; value <= 3; value += 1) {
          const option = document.createElement("option");
          option.value = String(value);
          option.textContent = value + " — " + SCALE_LABELS[String(value)];
          select.appendChild(option);
        }
        if (Number.isInteger(state.answers[item.id])) select.value = String(state.answers[item.id]);
        select.addEventListener("change",() => {
          if (select.value === "") delete state.answers[item.id];
          else state.answers[item.id] = Number(select.value);
          updateProgress();
          updateCriticalNote();
          scheduleSave();
        });
        row.append(question,label,select);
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
  el("progress-count").textContent=count+" dari "+itemIds.length+" butir dijawab";
  el("save-indicator").textContent=state.lastSavedAt?"Tersimpan "+new Date(state.lastSavedAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}):"Belum tersimpan";
  el("submit-assessment").disabled=state.busy||count!==itemIds.length;
}
function updateCriticalNote() {
  const critical=["SH_01","SI_01","SI_02","SI_03"].some(id=>itemIds.includes(id)&&state.answers[id]>=1);
  el("critical-note").classList.toggle("show",Boolean(critical));
}
function currentPayload(completed=false) {
  return {
    clientId,code,participantName:el("participant-name").value.trim().replace(/\s+/g," "),
    clientAge:Number(el("participant-age").value),consent:getConsentPayload(),
    safeModeActive:state.safeModeActive,answers:state.answers,completed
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
    if(data.draft){
      el("participant-name").value=data.draft.participantName||"";
      el("participant-age").value=data.draft.clientAge||"";
      el("privacy-consent").checked=Boolean(data.draft.consent&&data.draft.consent.accepted);
      el("guardian-name").value=data.draft.consent&&data.draft.consent.guardianName||"";
      el("guardian-consent").checked=Boolean(data.draft.consent&&data.draft.consent.guardianConsent);
      el("child-assent").checked=Boolean(data.draft.consent&&data.draft.consent.childAssent);
      state.answers=data.draft.answers||{};state.safeModeActive=Boolean(data.draft.safeModeActive);
      state.lastSavedAt=data.draft.updatedAt||null;
    }
    setGuardianVisibility();renderQuestionnaire();setSafeModeButton();
    el("assessment-form").hidden=false;
    if(data.status==="draft")setStatus("form-status","Draf sebelumnya berhasil dimuat. Jawaban tersimpan akan tetap tersedia pada tautan/perangkat terverifikasi ini.","success");
  } catch(error) {
    showError(error.message||"Tautan asesmen tidak dapat diverifikasi. Hubungi konselor untuk bantuan.");
  }
}
document.querySelectorAll("[data-session-tab]").forEach(button=>{
  button.addEventListener("click",()=>{
    state.activeSession=Number(button.dataset.sessionTab);
    document.querySelectorAll("[data-session-panel]").forEach(panel=>panel.hidden=Number(panel.dataset.sessionPanel)!==state.activeSession);
    document.querySelectorAll("[data-session-tab]").forEach(tab=>tab.setAttribute("aria-selected",String(tab===button)));
  });
});
el("participant-age").addEventListener("input",()=>{setGuardianVisibility();scheduleSave();});
["participant-name","guardian-name","guardian-consent","child-assent","privacy-consent"].forEach(id=>{
  el(id).addEventListener("change",()=>{setGuardianVisibility();scheduleSave();});
  if(id==="participant-name"||id==="guardian-name")el(id).addEventListener("input",scheduleSave);
});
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
init();
