(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const state = { user: null, client: null, clientToken: "", clientDevice: "", slots: [], inviteUrl: "", notes: new Map() };
  const esc = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
  const api = async (path, options = {}) => {
    const headers = new Headers(options.headers || {});
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (state.client) {
      headers.set("X-Client-Share-Token", state.clientToken);
      headers.set("X-Client-Device-ID", state.clientDevice);
    }
    const response = await fetch(path, { ...options, headers, credentials: "same-origin", cache: "no-store" });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.ok === false) {
      const error = new Error(result.message || "Permintaan tidak dapat diproses.");
      error.status = response.status; error.code = result.code || "";
      throw error;
    }
    return result;
  };
  const show = (id, visible = true) => { const el = $(id); if (el) el.hidden = !visible; };
  const status = (target, message, kind = "info") => {
    const el = $(target); if (!el) return;
    el.textContent = message; el.dataset.kind = kind; el.hidden = !message;
  };
  const dateParts = (date, time, timezone) => {
    const [y,m,d] = date.split("-").map(Number);
    const [h,min] = time.split(":").map(Number);
    let guess = Date.UTC(y, m - 1, d, h, min, 0);
    const target = Date.UTC(y, m - 1, d, h, min, 0);
    for (let i=0;i<4;i++) {
      const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: timezone, year:"numeric", month:"2-digit", day:"2-digit",
        hour:"2-digit", minute:"2-digit", hourCycle:"h23"
      }).formatToParts(new Date(guess));
      const get = type => Number(parts.find(p => p.type === type)?.value || 0);
      const represented = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), 0);
      const adjustment = target - represented;
      if (!adjustment) break;
      guess += adjustment;
    }
    return new Date(guess);
  };
  const dateInZone = (date, timezone) => {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year:"numeric", month:"2-digit", day:"2-digit" }).formatToParts(date);
    const get = type => parts.find(p=>p.type===type)?.value || "";
    return get("year")+"-"+get("month")+"-"+get("day");
  };
  const weekdayInZone = (dateString, timezone) => new Intl.DateTimeFormat("en-US", { timeZone: timezone, weekday:"short" }).format(dateParts(dateString,"12:00",timezone));
  const weekdayMap = { Sun:0, Mon:1, Tue:2, Wed:3, Thu:4, Fri:5, Sat:6 };
  const prettyTime = (date, timezone) => new Intl.DateTimeFormat("id-ID", {
    timeZone:timezone, weekday:"short", day:"2-digit", month:"short", year:"numeric",
    hour:"2-digit", minute:"2-digit", hourCycle:"h23"
  }).format(date);

  function showLogin() {
    show("tc-login-panel", true); show("tc-bootstrap-panel", false); show("tc-invite-accept-panel", false);
    show("tc-admin-panel", false); show("tc-counselor-panel", false);
    show("tc-client-panel", false); show("tc-app-header", false);
  }
  function showApp() {
    show("tc-login-panel", false); show("tc-bootstrap-panel", false); show("tc-invite-accept-panel", false); show("tc-client-panel", false);
    show("tc-app-header", true);
    $("tc-user-name").textContent = state.user.displayName + " · " + state.user.email;
    $("tc-user-role").textContent = state.user.roles.join(" / ");
    show("tc-admin-panel", state.user.roles.includes("system_admin"));
    show("tc-counselor-panel", state.user.roles.includes("counselor"));
    if (state.user.roles.includes("system_admin")) loadAdmin();
    if (state.user.roles.includes("counselor")) loadCounselor();
  }

  async function restoreSession() {
    try {
      const result = await api("/api/telecounseling/auth/me");
      state.user = result.user; showApp();
    } catch (_) { showLogin(); }
  }

  async function loadAdmin() {
    try {
      const [overview, counselors, assignments, google] = await Promise.all([
        api("/api/telecounseling/admin/overview"),
        api("/api/telecounseling/admin/users"),
        api("/api/telecounseling/admin/assignments"),
        api("/api/telecounseling/google/status")
      ]);
      $("tc-admin-counselor-count").textContent = overview.overview.counselors;
      $("tc-admin-assignment-count").textContent = overview.overview.activeAssignments;
      $("tc-admin-booking-count").textContent = overview.overview.pendingBookings;
      const connected = google.integration.connection_status === "connected";
      $("tc-google-status").textContent = connected
        ? "Terhubung: " + google.integration.google_account_email
        : "Belum terhubung. Hubungkan akun Google pusat untuk membuat Calendar dan Meet.";
      $("tc-google-status").dataset.state = connected ? "ready" : "pending";
      $("tc-counselor-select").innerHTML = '<option value="">Pilih konselor aktif</option>' +
        counselors.counselors.map(c => '<option value="'+esc(c.user_id)+'">'+esc(c.display_name)+' · '+esc(c.email)+'</option>').join("");
      $("tc-counselor-list").innerHTML = counselors.counselors.length
        ? counselors.counselors.map(c => '<div class="tc-row-card"><div><b>'+esc(c.display_name)+'</b><small>'+esc(c.email)+' · '+esc(c.profession || "Profesi belum diisi")+'</small></div><span class="tc-state">Aktif</span></div>').join("")
        : '<p class="tc-muted">Belum ada konselor yang diundang.</p>';
      $("tc-assignment-list").innerHTML = assignments.assignments.length
        ? assignments.assignments.map(a => '<div class="tc-row-card"><div><b>'+esc(a.client_id)+'</b><small>'+esc(a.counselor_name)+' · '+esc(a.counselor_email)+'</small></div><span class="tc-state">Konselor utama</span></div>').join("")
        : '<p class="tc-muted">Belum ada penugasan konselor utama.</p>';
    } catch (error) { status("tc-admin-status", error.message, "error"); }
  }

  async function loadCounselor() {
    try {
      const result = await api("/api/telecounseling/profile");
      const p = result.profile || {};
      $("tc-profile-title").value = p.professional_title || "";
      $("tc-profile-profession").value = p.profession || "";
      $("tc-profile-timezone").value = p.timezone || "Asia/Jakarta";
      await loadAvailability();
      await loadBookings();
    } catch (error) { status("tc-counselor-status", error.message, "error"); }
  }

  function availabilityRow(slot = {}) {
    const wrap = document.createElement("div");
    wrap.className = "tc-slot-row";
    wrap.innerHTML = '<label>Hari<select class="tc-slot-day"><option value="1">Senin</option><option value="2">Selasa</option><option value="3">Rabu</option><option value="4">Kamis</option><option value="5">Jumat</option><option value="6">Sabtu</option><option value="0">Minggu</option></select></label>'+
      '<label>Mulai<input class="tc-slot-start" type="time" value="'+esc(slot.start_local_time || "09:00")+'" required></label>'+
      '<label>Selesai<input class="tc-slot-end" type="time" value="'+esc(slot.end_local_time || "17:00")+'" required></label>'+
      '<label>Zona waktu<select class="tc-slot-timezone"><option>Asia/Jakarta</option><option>Asia/Makassar</option><option>Asia/Jayapura</option></select></label>'+
      '<button type="button" class="tc-btn tc-btn-light tc-slot-remove" aria-label="Hapus jadwal">Hapus</button>';
    wrap.querySelector(".tc-slot-day").value = String(slot.weekday ?? 1);
    wrap.querySelector(".tc-slot-timezone").value = slot.timezone || "Asia/Jakarta";
    wrap.querySelector(".tc-slot-remove").addEventListener("click",()=>wrap.remove());
    return wrap;
  }
  async function loadAvailability() {
    const result = await api("/api/telecounseling/availability");
    const host = $("tc-availability-slots"); host.innerHTML = "";
    (result.slots || []).forEach(slot => host.appendChild(availabilityRow(slot)));
    if (!host.children.length) host.appendChild(availabilityRow());
  }
  async function loadBookings() {
    try {
      const result = await api("/api/telecounseling/bookings");
      const host = $("tc-bookings-list");
      if (!result.bookings.length) { host.innerHTML = '<p class="tc-muted">Belum ada permintaan jadwal.</p>'; return; }
      host.innerHTML = result.bookings.map(b => {
        const canDecide = ["requested","reschedule_requested","meet_failed","approved"].includes(b.status);
        const canCancel = ["requested","approved","meet_pending","confirmed","meet_failed","reschedule_requested"].includes(b.status);
        const noteButton = b.sessionId ? '<button type="button" class="tc-btn tc-btn-light" data-note="'+esc(b.sessionId)+'">Catatan sesi</button>' : "";
        const cancelButton = canCancel ? '<button type="button" class="tc-btn tc-btn-danger" data-cancel-booking="'+esc(b.bookingId)+'">Batalkan sesi</button>' : "";
        return '<article class="tc-booking-card"><header><div><b>Klien · '+esc(b.clientId)+'</b><small>'+esc(prettyTime(new Date(b.start),b.timezone))+' – '+esc(prettyTime(new Date(b.end),b.timezone))+'</small></div><span class="tc-state">'+esc(b.status)+'</span></header>'+
          '<p class="tc-muted">'+esc(b.consultationType.replaceAll("_"," "))+' · Meet: '+esc(b.meetStatus || "belum dibuat")+'</p>'+
          (b.meetUrl ? '<p><a class="tc-link" href="'+esc(b.meetUrl)+'" target="_blank" rel="noopener noreferrer">Buka Google Meet</a></p>' : (b.meetStatus === "pending" ? '<p class="tc-muted">Tautan Google Meet sedang diproses.</p>' : ""))+
          '<div class="tc-actions">'+(canDecide?'<button class="tc-btn tc-btn-primary" data-decision="approve" data-booking="'+esc(b.bookingId)+'">'+(b.status==="approved"?"Coba Ulangi Buat Meet":"Setujui & Buat Meet")+'</button><button class="tc-btn tc-btn-danger" data-decision="reject" data-booking="'+esc(b.bookingId)+'">Tolak</button>':"")+noteButton+cancelButton+'</div></article>';
      }).join("");
      host.querySelectorAll("[data-decision]").forEach(button => button.addEventListener("click",async()=>{
        button.disabled=true;
        try { await api("/api/telecounseling/bookings/"+encodeURIComponent(button.dataset.booking)+"/decision",{method:"POST",body:JSON.stringify({decision:button.dataset.decision})}); await loadBookings(); }
        catch(error){button.disabled=false;status("tc-counselor-status",error.message,"error");}
      }));
      host.querySelectorAll("[data-note]").forEach(button => button.addEventListener("click",()=>openNote(button.dataset.note)));
      host.querySelectorAll("[data-cancel-booking]").forEach(button => button.addEventListener("click",async()=>{
        if(!confirm("Batalkan booking ini? Jika Google Meet sudah dibuat, acara kalender juga akan dibatalkan."))return;
        button.disabled=true;
        try {
          await api("/api/telecounseling/bookings/"+encodeURIComponent(button.dataset.cancelBooking)+"/cancel",{method:"POST"});
          status("tc-counselor-status","Booking berhasil dibatalkan.","success");
          await loadBookings();
        } catch(error) { button.disabled=false;status("tc-counselor-status",error.message,"error"); }
      }));
    } catch(error) { status("tc-counselor-status",error.message,"error"); }
  }

  const noteFields = [
    ["subjective","S — Subjective"],["objective","O — Objective"],
    ["assessment","A — Assessment"],["plan","P — Plan"],
    ["intervention","Intervensi"],["followUp","Tindak lanjut"]
  ];
  async function openNote(sessionId) {
    const panel = $("tc-note-panel"); panel.hidden=false;
    $("tc-note-title").textContent="Catatan sesi "+sessionId;
    $("tc-note-editor").innerHTML = '<p class="tc-muted">Memuat catatan terenkripsi…</p>';
    try {
      const result=await api("/api/telecounseling/sessions/"+encodeURIComponent(sessionId)+"/notes");
      const note=result.note || {};
      state.notes.set(sessionId,{revision:result.revision || 0,status:result.status || "draft"});
      $("tc-note-editor").innerHTML=noteFields.map(([key,label])=>
        '<label class="tc-field">'+esc(label)+'<textarea data-note-field="'+key+'" rows="3" '+(result.status==="final"?"disabled":"")+'>'+esc(note[key]||"")+'</textarea></label>').join("");
      $("tc-note-save").disabled=result.status==="final";
      $("tc-note-finalize").disabled=result.status==="final";
      $("tc-note-save").dataset.session=sessionId;
      $("tc-note-finalize").dataset.session=sessionId;
    } catch(error){$("tc-note-editor").innerHTML='<p class="tc-alert tc-alert-error">'+esc(error.message)+'</p>';}
  }
  async function saveNote(finalize) {
    const sessionId=(finalize ? $("tc-note-finalize") : $("tc-note-save")).dataset.session;
    if(!sessionId)return;
    const meta=state.notes.get(sessionId) || {revision:0};
    const note={};
    $("tc-note-editor").querySelectorAll("[data-note-field]").forEach(el=>note[el.dataset.noteField]=el.value);
    try{
      const result=await api("/api/telecounseling/sessions/"+encodeURIComponent(sessionId)+"/notes",{method:"PUT",body:JSON.stringify({
        note,expectedRevision:meta.revision,status:finalize?"final":"draft"
      })});
      state.notes.set(sessionId,{revision:result.revision,status:result.status});
      await openNote(sessionId);
      status("tc-note-status",finalize?"Catatan final telah dikunci.":"Draf catatan berhasil disimpan.","success");
    }catch(error){status("tc-note-status",error.message,"error");}
  }

  function clientHeadersReady(result) {
    state.client = result.clientId;
    show("tc-login-panel",false);show("tc-bootstrap-panel",false);
    show("tc-admin-panel",false);show("tc-counselor-panel",false);
    show("tc-app-header",false);show("tc-client-panel",true);
    $("tc-client-id").textContent = result.clientId;
  }
  function getClientParams() {
    const query = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/,""));
    return { clientId:(query.get("client")||query.get("clientId")||"").trim(), token:hash.get("access")||"" };
  }
  async function startClientPortal() {
    const params=getClientParams();
    if(!/^[A-Za-z0-9_-]{1,100}$/.test(params.clientId)||!/^[A-Za-z0-9_-]{40,80}$/.test(params.token))return false;
    state.client=params.clientId;state.clientToken=params.token;
    const key="asesmen_device_"+state.client;
    let device="";
    try{device=localStorage.getItem(key)||"";}catch(_){}
    if(!/^[A-Fa-f0-9]{64}$/.test(device)){
      const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);
      device=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
      try{localStorage.setItem(key,device);}catch(_){}
    }
    state.clientDevice=device;
    try {
      await fetch("/api/client-access/claim",{method:"POST",headers:{"Content-Type":"application/json","X-Client-Share-Token":state.clientToken},body:JSON.stringify({clientId:state.client,deviceId:device}),credentials:"same-origin",cache:"no-store"}).then(async r=>{const d=await r.json().catch(()=>({}));if(!r.ok||!d.ok)throw new Error(d.message||"Tautan klien tidak dapat diverifikasi.");});
      clientHeadersReady({clientId:state.client});
      await loadClientConsent();
      await loadClientBookings();
      return true;
    } catch(error) {
      show("tc-login-panel",false);show("tc-bootstrap-panel",false);show("tc-client-panel",true);
      $("tc-client-id").textContent=state.client;
      status("tc-client-status",error.message,"error");
      return true;
    }
  }
  async function loadClientConsent() {
    try{
      const result=await api("/api/telecounseling/client/consent?clientId="+encodeURIComponent(state.client));
      const granted=Boolean(result.consent && result.consent.consent_status==="granted");
      show("tc-client-consent-form",!granted);show("tc-client-booking-area",granted);
      $("tc-consent-status").textContent=granted?"Persetujuan telekonseling telah tercatat.":"Persetujuan diperlukan sebelum memilih jadwal.";
      if(granted)await loadClientAvailability();
    }catch(error){status("tc-client-status",error.message,"error");}
  }
  async function loadClientAvailability() {
    try{
      const result=await api("/api/telecounseling/client/availability?clientId="+encodeURIComponent(state.client));
      state.slots=result.slots||[];
      $("tc-assigned-counselor").textContent=result.counselor;
      buildClientSlotOptions(result);
    }catch(error){status("tc-client-status",error.message,"error");}
  }
  function buildClientSlotOptions(data) {
    const options=[];
    const timezone=data.timezone||"Asia/Jakarta";
    const startDate=dateInZone(new Date(),timezone);
    const [y,m,d]=startDate.split("-").map(Number);
    const weekdayNames=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
    const dates=Array.from({length:30},(_,i)=>new Date(Date.UTC(y,m-1,d+i,12)));
    for(const dateObj of dates){
      const date= dateObj.toISOString().slice(0,10);
      const weekday=weekdayMap[weekdayInZone(date,timezone)];
      const todays=(data.slots||[]).filter(slot=>Number(slot.weekday)===weekday&&slot.timezone===timezone&&slot.effective_from<=date&&(!slot.effective_until||slot.effective_until>=date));
      for(const slot of todays){
        const startMinutes=Number(slot.start_local_time.slice(0,2))*60+Number(slot.start_local_time.slice(3,5));
        const endMinutes=Number(slot.end_local_time.slice(0,2))*60+Number(slot.end_local_time.slice(3,5));
        for(let minute=startMinutes;minute+30<=endMinutes;minute+=15){
          for(const duration of [30,45,60]){
            if(minute+duration>endMinutes)continue;
            const localStart=String(Math.floor(minute/60)).padStart(2,"0")+":"+String(minute%60).padStart(2,"0");
            const localEnd=String(Math.floor((minute+duration)/60)).padStart(2,"0")+":"+String((minute+duration)%60).padStart(2,"0");
            const start=dateParts(date,localStart,timezone),end=dateParts(date,localEnd,timezone);
            if(start.getTime()<Date.now()+5*60*1000)continue;
            const label=prettyTime(start,timezone)+" – "+new Intl.DateTimeFormat("id-ID",{timeZone:timezone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(end)+" ("+duration+" menit)";
            options.push({start:start.toISOString(),end:end.toISOString(),label});
          }
        }
      }
    }
    const select=$("tc-client-slot-select");
    select.innerHTML=options.length?'<option value="">Pilih jadwal tersedia</option>'+options.sort((a,b)=>a.start.localeCompare(b.start)).map((o,i)=>'<option value="'+i+'">'+esc(o.label)+'</option>').join(""):'<option value="">Belum ada slot tersedia dalam 30 hari</option>';
    select._slotOptions=options;
  }
  async function loadClientBookings(){
    try{
      const result=await api("/api/telecounseling/client/bookings?clientId="+encodeURIComponent(state.client));
      $("tc-client-bookings").innerHTML=result.bookings.length?result.bookings.map(b=>{
        const canCancel=["requested","approved","meet_pending","confirmed","meet_failed","reschedule_requested"].includes(b.status);
        return '<article class="tc-booking-card"><header><div><b>'+esc(prettyTime(new Date(b.start),b.timezone))+'</b><small>'+esc(b.consultationType.replaceAll("_"," "))+'</small></div><span class="tc-state">'+esc(b.status)+'</span></header>'+
          (b.meetUrl?'<p><a class="tc-link" href="'+esc(b.meetUrl)+'" target="_blank" rel="noopener noreferrer">Buka Google Meet</a></p>':'<p class="tc-muted">Tautan Meet akan muncul setelah sesi berhasil dibuat oleh Google.</p>')+
          (canCancel?'<div class="tc-actions"><button class="tc-btn tc-btn-danger" type="button" data-client-cancel="'+esc(b.bookingId)+'">Batalkan booking</button></div>':"")+'</article>';
      }).join(""):'<p class="tc-muted">Belum ada booking telekonseling.</p>';
      $("tc-client-bookings").querySelectorAll("[data-client-cancel]").forEach(button=>button.addEventListener("click",async()=>{
        if(!confirm("Batalkan permintaan/sesi ini? Acara Google Calendar juga akan dibatalkan bila sudah dibuat."))return;
        button.disabled=true;
        try {
          await api("/api/telecounseling/client/bookings/"+encodeURIComponent(button.dataset.clientCancel)+"/cancel",{
            method:"POST",body:JSON.stringify({clientId:state.client})
          });
          status("tc-client-status","Booking berhasil dibatalkan.","success");
          await loadClientBookings();
        } catch(error){button.disabled=false;status("tc-client-status",error.message,"error");}
      }));
    }catch(error){status("tc-client-status",error.message,"error");}
  }

  $("tc-login-form").addEventListener("submit",async event=>{
    event.preventDefault();status("tc-login-status","");
    const button=$("tc-login-submit");button.disabled=true;
    try{
      const result=await api("/api/telecounseling/auth/login",{method:"POST",body:JSON.stringify({
        email:$("tc-login-email").value,password:$("tc-login-password").value
      })});
      state.user=result.user;showApp();
    }catch(error){status("tc-login-status",error.message,"error");}
    finally{button.disabled=false;}
  });
  $("tc-bootstrap-open").addEventListener("click",()=>show("tc-bootstrap-panel",true));
  $("tc-bootstrap-cancel").addEventListener("click",()=>show("tc-bootstrap-panel",false));
  $("tc-bootstrap-form").addEventListener("submit",async event=>{
    event.preventDefault();status("tc-bootstrap-status","");
    const button=$("tc-bootstrap-submit");button.disabled=true;
    try{
      const result=await api("/api/telecounseling/admin/bootstrap",{method:"POST",body:JSON.stringify({
        email:$("tc-bootstrap-email").value,displayName:$("tc-bootstrap-name").value,
        password:$("tc-bootstrap-password").value,token:$("tc-bootstrap-token").value
      })});
      state.user=result.user;showApp();
    }catch(error){status("tc-bootstrap-status",error.message,"error");}
    finally{button.disabled=false;}
  });
  $("tc-invite-accept-form").addEventListener("submit",async event=>{
    event.preventDefault();status("tc-invite-accept-status","");
    const button=$("tc-invite-accept-submit");button.disabled=true;
    try{
      const result=await api("/api/telecounseling/invitations/accept",{method:"POST",body:JSON.stringify({
        token:$("tc-invite-token").value,
        displayName:$("tc-invite-accept-name").value,
        password:$("tc-invite-accept-password").value
      })});
      state.user=result.user;showApp();
      history.replaceState(null,"",location.pathname);
    }catch(error){status("tc-invite-accept-status",error.message,"error");}
    finally{button.disabled=false;}
  });
  $("tc-logout").addEventListener("click",async()=>{
    try{await api("/api/telecounseling/auth/logout",{method:"POST"});}catch(_){}
    state.user=null;showLogin();
  });
  $("tc-invite-form").addEventListener("submit",async event=>{
    event.preventDefault();status("tc-admin-status","");
    try{
      const result=await api("/api/telecounseling/admin/invitations",{method:"POST",body:JSON.stringify({email:$("tc-invite-email").value})});
      state.inviteUrl=result.invitationUrl;
      $("tc-invite-link").value=result.invitationUrl;show("tc-invite-result",true);
      status("tc-admin-status","Undangan dibuat. Tautan hanya dapat digunakan satu kali dan kedaluwarsa dalam 7 hari.","success");
      $("tc-invite-email").value="";await loadAdmin();
    }catch(error){status("tc-admin-status",error.message,"error");}
  });
  $("tc-copy-invite").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(state.inviteUrl);status("tc-admin-status","Tautan undangan disalin.","success");}
    catch(_){$("tc-invite-link").select();status("tc-admin-status","Salin tautan yang dipilih secara manual.","info");}
  });
  $("tc-google-connect").addEventListener("click",()=>location.href="/api/telecounseling/google/start");
  $("tc-assign-form").addEventListener("submit",async event=>{
    event.preventDefault();
    try{
      await api("/api/telecounseling/admin/assignments",{method:"POST",body:JSON.stringify({
        clientId:$("tc-assign-client").value.trim(),counselorUserId:$("tc-counselor-select").value
      })});
      $("tc-assign-client").value="";status("tc-admin-status","Konselor utama berhasil ditetapkan. Penugasan sebelumnya ditutup dan riwayat tetap tersimpan.","success");await loadAdmin();
    }catch(error){status("tc-admin-status",error.message,"error");}
  });
  let generatedClientLink = "";
  $("tc-build-client-link").addEventListener("click",()=>{
    try{
      const source = new URL($("tc-source-client-link").value.trim(), location.origin);
      const query = new URLSearchParams(source.search);
      const hash = new URLSearchParams(source.hash.replace(/^#/,""));
      const clientId = (query.get("client") || query.get("clientId") || "").trim();
      const shareToken = hash.get("access") || "";
      if(!/^[A-Za-z0-9_-]{1,100}$/.test(clientId) || !/^[A-Za-z0-9_-]{40,80}$/.test(shareToken)) {
        throw new Error("Tautan sumber tidak memuat ID Klien dan token akses yang sah.");
      }
      const destination = new URL("/telecounseling.html", location.origin);
      destination.searchParams.set("client",clientId);
      destination.hash = "access=" + encodeURIComponent(shareToken);
      generatedClientLink = destination.toString();
      $("tc-client-link-result").value = generatedClientLink;
      show("tc-client-link-result-wrap",true);show("tc-copy-client-link",true);
      status("tc-client-link-status","Tautan Telekonseling berhasil dibuat. Pastikan klien sudah ditetapkan kepada konselor utama sebelum dibagikan.","success");
    }catch(error){show("tc-client-link-result-wrap",false);show("tc-copy-client-link",false);status("tc-client-link-status",error.message,"error");}
  });
  $("tc-copy-client-link").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(generatedClientLink);status("tc-client-link-status","Tautan klien disalin.","success");}
    catch(_){$("tc-client-link-result").select();status("tc-client-link-status","Salin teks tautan yang telah dipilih secara manual.","info");}
  });
  $("tc-profile-form").addEventListener("submit",async event=>{
    event.preventDefault();
    try{
      await api("/api/telecounseling/profile",{method:"POST",body:JSON.stringify({
        professionalTitle:$("tc-profile-title").value,profession:$("tc-profile-profession").value,timezone:$("tc-profile-timezone").value
      })});
      status("tc-counselor-status","Profil konselor disimpan.","success");await loadAvailability();
    }catch(error){status("tc-counselor-status",error.message,"error");}
  });
  $("tc-add-slot").addEventListener("click",()=>$("tc-availability-slots").appendChild(availabilityRow()));
  $("tc-save-availability").addEventListener("click",async()=>{
    const slots=Array.from($("tc-availability-slots").querySelectorAll(".tc-slot-row")).map(row=>({
      weekday:Number(row.querySelector(".tc-slot-day").value),
      startLocalTime:row.querySelector(".tc-slot-start").value,
      endLocalTime:row.querySelector(".tc-slot-end").value,
      timezone:row.querySelector(".tc-slot-timezone").value,
      effectiveFrom:dateInZone(new Date(),row.querySelector(".tc-slot-timezone").value)
    }));
    try{await api("/api/telecounseling/availability",{method:"POST",body:JSON.stringify({slots})});status("tc-counselor-status","Jadwal praktik berhasil disimpan.","success");}
    catch(error){status("tc-counselor-status",error.message,"error");}
  });
  $("tc-refresh-bookings").addEventListener("click",loadBookings);
  $("tc-note-save").addEventListener("click",()=>saveNote(false));
  $("tc-note-finalize").addEventListener("click",()=>{
    if(confirm("Kunci catatan sesi sebagai final? Catatan final tidak dapat diubah melalui aplikasi."))saveNote(true);
  });
  $("tc-note-close").addEventListener("click",()=>show("tc-note-panel",false));
  $("tc-client-consent-form").addEventListener("submit",async event=>{
    event.preventDefault();
    if(!$("tc-client-consent-check").checked){status("tc-client-status","Centang persetujuan sebelum melanjutkan.","error");return;}
    try{
      await api("/api/telecounseling/client/consent",{method:"POST",body:JSON.stringify({
        clientId:state.client,policyVersion:"telecounseling-informed-consent-v1",status:"granted"
      })});
      status("tc-client-status","Persetujuan tercatat.","success");await loadClientConsent();await loadClientBookings();
    }catch(error){status("tc-client-status",error.message,"error");}
  });
  $("tc-client-withdraw-consent").addEventListener("click",async()=>{
    if(!confirm("Menarik persetujuan akan menghentikan booking baru. Riwayat booking yang sudah ada tetap tercatat. Lanjutkan?"))return;
    try{
      await api("/api/telecounseling/client/consent",{method:"POST",body:JSON.stringify({
        clientId:state.client,policyVersion:"telecounseling-informed-consent-v1",status:"withdrawn"
      })});
      status("tc-client-status","Persetujuan ditarik. Booking baru dinonaktifkan.","success");await loadClientConsent();
    }catch(error){status("tc-client-status",error.message,"error");}
  });
  $("tc-client-refresh").addEventListener("click",async()=>{await loadClientConsent();await loadClientBookings();});
  $("tc-client-book-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const option=$("tc-client-slot-select").selectedOptions[0];
    const index=Number(option?.value);
    const selected=$("tc-client-slot-select")._slotOptions?.[index];
    if(!selected){status("tc-client-status","Pilih slot jadwal yang tersedia.","error");return;}
    try{
      await api("/api/telecounseling/client/bookings",{method:"POST",headers:{"Idempotency-Key":crypto.randomUUID()},body:JSON.stringify({
        clientId:state.client,start:selected.start,end:selected.end,consultationType:$("tc-client-type").value
      })});
      status("tc-client-status","Permintaan booking terkirim. Jadwal menunggu persetujuan konselor utama.","success");
      await loadClientBookings();await loadClientAvailability();
    }catch(error){status("tc-client-status",error.message,"error");}
  });
  (async()=>{
    if(new URLSearchParams(location.search).get("google")){
      const result=new URLSearchParams(location.search).get("google");
      const messages={connected:"Google Calendar pusat berhasil dihubungkan.",failed:"Koneksi Google dibatalkan atau gagal.",reauthorize:"Google meminta otorisasi ulang.", "wrong-account":"Akun Google yang digunakan bukan akun pusat yang ditetapkan."};
      status("tc-login-status",messages[result]||"Status koneksi Google diperbarui.",result==="connected"?"success":"info");
      history.replaceState(null,"",location.pathname);
    }
    if(await startClientPortal())return;
    const invite=new URLSearchParams(location.search).get("invite");
    if(invite){
      showLogin();show("tc-invite-accept-panel",true);
      $("tc-invite-token").value=invite;
    }else await restoreSession();
  })();
})();
