(function () {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const params = new URLSearchParams(window.location.search);
  const clientId = String(params.get("client") || "").trim();
  const instrument = String(params.get("instrument") || "").trim();
  const code = String(params.get("code") || "").trim();
  const definition = window.HivPsychosocial && window.HivPsychosocial.DEFINITIONS[instrument];
  let accessToken = "";
  let deviceId = "";
  let answers = {};
  let consent = null;
  let step = 0;
  let saving = false;
  let savePromise = null;
  let saveTimer = null;
  let lastSavedAt = null;

  function showPanel(id) {
    ["consent-panel","quiz-panel","done-panel","paused-panel"].forEach(name => $(name).hidden = name !== id);
  }
  function setStatus(id,message,type) {
    const node=$(id); if(!node)return;
    node.textContent=message||"";
    node.className="status"+(type?" "+type:"");
  }
  function showError(message) {
    $("page-title").textContent="Tautan belum dapat dibuka";
    $("page-subtitle").textContent=message;
    $("notice").hidden=false;
    $("notice").textContent=message;
  }
  function safeToken() {
    const hash=new URLSearchParams(window.location.hash.replace(/^#/,""));
    const fromUrl=hash.get("access")||"";
    const storageKey="hiv-psychosocial-access:"+code;
    try {
      accessToken=fromUrl||sessionStorage.getItem(storageKey)||"";
      if(fromUrl)sessionStorage.setItem(storageKey,fromUrl);
      if(fromUrl)history.replaceState(null,document.title,window.location.pathname+window.location.search);
      if(!accessToken)throw new Error("Token akses tidak ditemukan pada tautan.");
    } catch(error) { throw new Error(error.message||"Penyimpanan sesi perangkat tidak tersedia."); }
  }
  function getDeviceId() {
    const key="hiv-psychosocial-device:"+clientId+":"+instrument;
    let existing="";
    try { existing=localStorage.getItem(key)||""; } catch(_) { throw new Error("Penyimpanan aman perangkat tidak tersedia pada browser ini."); }
    if(/^[a-f0-9]{64}$/i.test(existing))return existing;
    const bytes=new Uint8Array(32);
    crypto.getRandomValues(bytes);
    const value=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
    try { localStorage.setItem(key,value); } catch(_) { throw new Error("Browser tidak mengizinkan penyimpanan identitas perangkat."); }
    return value;
  }
  function headers(json) {
    const value={
      "X-HIV-Assessment-Token":accessToken,
      "X-Client-Device-ID":deviceId,
      "Accept":"application/json"
    };
    if(json)value["Content-Type"]="application/json";
    return value;
  }
  async function api(path,options) {
    const response=await fetch(path,Object.assign({cache:"no-store"},options||{}));
    const data=await response.json().catch(()=>({}));
    if(!response.ok||data.ok!==true)throw new Error(data.message||("Permintaan gagal (HTTP "+response.status+")."));
    return data;
  }
  function questionCount() { return definition.questions.length; }
  function isAnswered(value) { return window.HivPsychosocial.hasValue(value); }
  function escapeText(value) { return String(value==null?"":value); }
  function createOption(inputType,name,value,label,checked,onChange) {
    const row=document.createElement("label");row.className="option";
    const input=document.createElement("input");input.type=inputType;input.name=name;input.value=String(value);input.checked=Boolean(checked);
    input.addEventListener("change",()=>onChange(input));
    const text=document.createElement("span");text.textContent=label;
    row.append(input,text);return row;
  }
  function updateAnswer(question,value) {
    if(!isAnswered(value)){delete answers[question.id];scheduleDraftSave();return;}
    answers[question.id]=value;
    scheduleDraftSave();
  }
  function isQuestionAnswered(question) {
    if(!question)return false;
    if(question.type==="frequency-grid"){
      const group=answers.q19&&typeof answers.q19==="object"?answers.q19:{};
      return Array.isArray(question.rows)&&question.rows.every(row=>
        Number.isInteger(group[row[0]])&&group[row[0]]>=0&&group[row[0]]<=3
      );
    }
    const value=answers[question.id];
    if(question.type==="multi")return Array.isArray(value)&&value.length>0;
    return isAnswered(value);
  }
  function firstUnansweredQuestionIndex() {
    const index=definition.questions.findIndex(question=>!isQuestionAnswered(question));
    return index<0?Math.max(0,questionCount()-1):index;
  }
  function setSaveIndicator(message) {
    const node=$("save-indicator");
    if(node)node.textContent=message||"Belum tersimpan";
  }
  function scheduleDraftSave() {
    if(!consent||consent.accepted!==true||saving)return;
    if(saveTimer)clearTimeout(saveTimer);
    setSaveIndicator("Menyimpan…");
    saveTimer=setTimeout(()=>{
      saveTimer=null;
      saveDraft(false).catch(error=>{
        setSaveIndicator("Belum tersimpan");
        setStatus("quiz-status",error.message||"Jawaban belum tersimpan. Periksa koneksi.","error");
      });
    },700);
  }
  function renderCurrentQuestion() {
    const question=definition.questions[step];
    const total=questionCount();
    const current=step+1;
    const percent=window.QuestionnaireUI
      ?window.QuestionnaireUI.updateProgress({current,total,label:$("progress-label"),bar:$("progress-fill")})
      :Math.round(current/total*100);
    $("progress-percent").textContent=percent+"%";
    if(!saving&&$("save-indicator")&&$("save-indicator").textContent!=="Menyimpan…"){
      const savedLabel=lastSavedAt?"Tersimpan "+new Date(lastSavedAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}):"Belum tersimpan";
      setSaveIndicator(savedLabel);
    }
    $("question-section").textContent=question.section||"Pertanyaan";
    $("question-title").textContent=question.text;
    const host=$("question-content");host.replaceChildren();
    const existing=answers[question.id];
    if(question.type==="multi"){
      const selected=new Set(Array.isArray(existing)?existing:[]);
      question.options.forEach(([value,label])=>{
        host.appendChild(createOption("checkbox",question.id,value,label,selected.has(value),input=>{
          const next=new Set(Array.isArray(answers[question.id])?answers[question.id]:[]);
          if(input.checked){
            if(value==="tidak_ada")next.clear();
            else next.delete("tidak_ada");
            next.add(value);
          }else next.delete(value);
          updateAnswer(question,Array.from(next));
          if(value==="tidak_ada"&&input.checked){
            host.querySelectorAll('input[type="checkbox"]').forEach(other=>{if(other!==input)other.checked=false;});
          }else if(input.checked){
            const noneOption=host.querySelector('input[type="checkbox"][value="tidak_ada"]');
            if(noneOption)noneOption.checked=false;
          }
        }));
      });
    } else if(question.type==="frequency-grid"){
      const currentValues=existing&&typeof existing==="object"?existing:{};
      question.rows.forEach(([key,label])=>{
        const row=document.createElement("div");row.className="grid-row";
        const prompt=document.createElement("p");prompt.textContent=key.toUpperCase()+". "+label;row.appendChild(prompt);
        const options=document.createElement("div");options.className="grid-options";
        question.options.forEach(([value,optionLabel])=>{
          const labelNode=document.createElement("label");
          const input=document.createElement("input");input.type="radio";input.name=key;input.value=value;input.checked=Number(currentValues[key])===Number(value);
          input.addEventListener("change",()=>{
            const next=Object.assign({},answers.q19||{});
            next[key]=Number(value);
            if(Object.keys(next).length)answers.q19=next;
            scheduleDraftSave();
          });
          const text=document.createElement("span");text.textContent=optionLabel;
          labelNode.append(input,text);options.appendChild(labelNode);
        });
        row.appendChild(options);host.appendChild(row);
      });
    } else {
      const numeric=question.type==="likert"||question.type==="frequency";
      question.options.forEach(([value,label])=>{
        const checked=existing!==undefined&&String(existing)===String(value);
        host.appendChild(createOption("radio",question.id,value,label,checked,input=>{
          updateAnswer(question,numeric?Number(input.value):input.value);
        }));
      });
    }
    $("back-btn").disabled=step===0;
    $("next-btn").hidden=step===total-1;
    $("finish-btn").hidden=step!==total-1;
    $("skip-btn").hidden=true;
    $("next-btn").disabled=step<total-1&&!isQuestionAnswered(question);
    $("finish-btn").disabled=step===total-1&&!isQuestionAnswered(question);
    if($("next-btn"))$("next-btn").setAttribute("aria-disabled",String($("next-btn").disabled));
    setStatus("quiz-status","");
  }
  async function saveDraft(completed) {
    if(saveTimer){clearTimeout(saveTimer);saveTimer=null;}
    if(savePromise){
      const pending=await savePromise;
      return completed?saveDraft(true):pending;
    }
    const snapshot={
      clientId,instrument,code,
      answers:JSON.parse(JSON.stringify(answers)),
      consent:consent?Object.assign({},consent):null,
      completed:Boolean(completed),
      currentQuestionIndex:completed?questionCount()-1:step
    };
    saving=true;
    ["next-btn","back-btn","skip-btn","finish-btn","save-exit-btn"].forEach(id=>{if($(id))$(id).disabled=true;});
    setSaveIndicator(completed?"Mengirim…":"Menyimpan…");
    setStatus("quiz-status",completed?"Mengirim jawaban…":"Menyimpan draf…");
    savePromise=(async()=>{
      try {
        const data=await api("/api/hiv-psychosocial",{
          method:"POST",headers:headers(true),body:JSON.stringify(snapshot)
        });
        lastSavedAt=new Date().toISOString();
        setSaveIndicator("Tersimpan "+new Date(lastSavedAt).toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}));
        setStatus("quiz-status",completed?"Jawaban berhasil dikirim.":"Jawaban tersimpan otomatis dan dapat dilanjutkan kembali.","success");
        return data;
      } finally {
        saving=false;
        ["next-btn","back-btn","skip-btn","finish-btn","save-exit-btn"].forEach(id=>{if($(id))$(id).disabled=false;});
      }
    })();
    try{return await savePromise;}
    finally{savePromise=null;}
  }
  async function begin() {
    if(!$("accept-consent").checked){setStatus("consent-status","Persetujuan perlu dicentang sebelum melanjutkan.","error");return;}
    consent={accepted:true,version:"hiv-psychosocial-consent-2026-12-v1",acceptedAt:new Date().toISOString()};
    try{
      await saveDraft(false);
      showPanel("quiz-panel");renderCurrentQuestion();
    }catch(error){setStatus("consent-status",error.message||"Persetujuan dan draf belum tersimpan. Coba kembali.","error");}
  }
  async function next() {
    const question=definition.questions[step];
    if(!isQuestionAnswered(question)){
      setStatus("quiz-status","Jawab pertanyaan ini terlebih dahulu. Jawaban tersimpan otomatis setelah dipilih.","error");
      return;
    }
    if(step>=questionCount()-1)return finish();
    const previousStep=step;
    step=Math.min(step+1,questionCount()-1);
    renderCurrentQuestion();
    try{await saveDraft(false);}
    catch(error){step=previousStep;renderCurrentQuestion();setStatus("quiz-status",error.message||"Posisi pengisian belum tersimpan. Coba kembali.","error");}
  }
  async function previous() {
    if(step===0)return;
    const previousStep=step;
    step=Math.max(0,step-1);
    renderCurrentQuestion();
    try{await saveDraft(false);}
    catch(error){step=previousStep;renderCurrentQuestion();setStatus("quiz-status",error.message||"Posisi pengisian belum tersimpan. Coba kembali.","error");}
  }
  async function skip() {
    setStatus("quiz-status","Butir ini wajib untuk menghitung hasil. Anda dapat menyimpan jeda tanpa mengirim jawaban.","error");
  }
    async function finish() {
    const missing=definition.questions.findIndex(question=>!isQuestionAnswered(question));
    if(missing!==-1){
      step=missing;renderCurrentQuestion();
      setStatus("quiz-status","Masih ada butir yang wajib dijawab. Lengkapi butir yang ditampilkan sebelum mengirim.","error");
      return;
    }
    if(!window.confirm("Kirim seluruh jawaban yang telah diisi untuk ditinjau pemeriksa? Setelah dikirim, jawaban dikunci."))return;
    try{
      const result=await saveDraft(true);
      $("page-title").textContent="Pengisian selesai";
      $("page-subtitle").textContent=definition.title;
      $("done-copy").textContent="Jawaban diterima. Jumlah pertanyaan terisi: "+result.answeredCount+" dari "+result.totalItems+". Hasil akan ditinjau pemeriksa.";
      $("safety-guidance").hidden=!(result.safetyPriority===true);
      $("k2-psychoeducation").hidden=instrument!=="K2";
      showPanel("done-panel");
    }catch(error){setStatus("quiz-status",error.message||"Jawaban belum berhasil dikirim.","error");}
  }
  async function saveAndExit() {
    try{await saveDraft(false);showPanel("paused-panel");}
    catch(error){setStatus("quiz-status",error.message||"Draf belum berhasil disimpan.","error");}
  }
  function setInstrumentHeading() {
    $("page-title").textContent=definition.title;
    $("page-subtitle").textContent=definition.description;
    $("instrument-pill").textContent=instrument==="K1"?"Kuesioner independen • 21 item":"Kuesioner independen • 24 butir";
    $("consent-description").textContent="Anda akan mengisi "+definition.title+". Seluruh butir diperlukan untuk menghitung hasil instrumen ini. Anda dapat menyimpan jeda dan melanjutkan dari halaman terakhir yang tersimpan; hentikan pengisian dan hubungi konselor bila merasa tidak nyaman.";
  }
  async function init() {
    if(!definition||!clientId||!/^[A-Za-z0-9_-]{1,100}$/.test(clientId)||!/^[A-Za-z0-9_-]{40,80}$/.test(code)){
      showError("Parameter tautan tidak lengkap atau tidak valid. Hubungi konselor untuk meminta tautan baru.");return;
    }
    setInstrumentHeading();
    try {
      safeToken();deviceId=getDeviceId();
      const claim=await api("/api/hiv-psychosocial/claim",{
        method:"POST",headers:headers(true),
        body:JSON.stringify({clientId,instrument,code,deviceId})
      });
      if(!claim.claimed)throw new Error("Perangkat belum berhasil diverifikasi.");
      const data=await api("/api/hiv-psychosocial?clientId="+encodeURIComponent(clientId)+"&instrument="+instrument+"&code="+encodeURIComponent(code),{headers:headers(false)});
      if(data.status==="completed"){
        $("page-title").textContent="Pengisian selesai";
        $("page-subtitle").textContent=definition.title;
        $("done-copy").textContent="Jawaban sebelumnya telah diterima pada "+(data.submittedAt?new Date(data.submittedAt).toLocaleString("id-ID"):"waktu yang tercatat")+". Tautan ini tidak dapat digunakan untuk mengirim ulang.";
        $("safety-guidance").hidden=!(data.safetyPriority===true);
        $("k2-psychoeducation").hidden=instrument!=="K2";
        showPanel("done-panel");return;
      }
      if(data.draft){
        answers=data.draft.answers||{};
        consent=data.draft.consent||null;
        const restoredIndex=Number(data.draft.currentQuestionIndex);
        step=Number.isInteger(restoredIndex)&&restoredIndex>=0&&restoredIndex<questionCount()
          ?restoredIndex:firstUnansweredQuestionIndex();
        lastSavedAt=data.draft.updatedAt||null;
      }
      if(consent&&consent.accepted===true){showPanel("quiz-panel");renderCurrentQuestion();}
      else showPanel("consent-panel");
    }catch(error){showError(error.message||"Tautan belum dapat diverifikasi. Periksa koneksi atau hubungi konselor.");}
  }

  $("begin-btn").addEventListener("click",begin);
  $("next-btn").addEventListener("click",next);
  $("back-btn").addEventListener("click",previous);
  $("skip-btn").addEventListener("click",skip);
  $("finish-btn").addEventListener("click",finish);
  $("save-exit-btn").addEventListener("click",saveAndExit);
  init();
})();