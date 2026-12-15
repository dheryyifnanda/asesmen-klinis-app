/* RuangTeduh Telehealth Session — Jitsi public test integration.
 * TEST ONLY: do not use real client names, IDs, or clinical information.
 * meet.jit.si is not approved here for production clinical consultations.
 */
(function(){
  "use strict";
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let apiPromise=null;
  function loadJitsiApi(){
    if(window.JitsiMeetExternalAPI) return Promise.resolve(window.JitsiMeetExternalAPI);
    if(apiPromise) return apiPromise;
    apiPromise=new Promise((resolve,reject)=>{
      const existing=document.querySelector('script[data-ruangteduh-jitsi]');
      const script=existing||document.createElement("script");
      const fail=()=>{apiPromise=null;reject(new Error("Skrip Jitsi Meet tidak dapat dimuat."));};
      script.addEventListener("load",()=>window.JitsiMeetExternalAPI?resolve(window.JitsiMeetExternalAPI):fail(),{once:true});
      script.addEventListener("error",fail,{once:true});
      if(!existing){script.src="https://meet.jit.si/external_api.js";script.async=true;script.dataset.ruangteduhJitsi="true";document.head.appendChild(script);}
    });
    return apiPromise;
  }
  function randomRoom(){
    const bytes=new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return "ruangteduh-test-"+Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
  }
  function createDashboardPanel(){
    const root=document.createElement("section");
    root.className="rt-telehealth";
    root.innerHTML=`
      <header class="rt-telehealth-header">
        <div><p class="rt-telehealth-eyebrow">RUANGTEDUH · LAYANAN KONSELING</p><h2>Telehealth Session</h2><p>Uji coba integrasi video Jitsi langsung di dalam RuangTeduh.</p></div>
        <span class="rt-telehealth-status"><i></i> Mode uji coba</span>
      </header>
      <div class="rt-telehealth-notice rt-telehealth-warning" role="alert"><strong>PENTING — UJI COBA SAJA.</strong> Jangan masukkan nama asli, ID klien, atau informasi klinis. meet.jit.si merupakan layanan publik untuk pengujian integrasi, bukan layanan produksi klinis. Data jadwal di bawah hanya tersimpan sementara di halaman ini.</div>
      <div class="rt-telehealth-grid">
        <article class="rt-telehealth-stat"><span>Ruang uji coba</span><strong data-count>0</strong><small>Dibuat pada halaman ini</small></article>
        <article class="rt-telehealth-stat"><span>Platform</span><strong>Jitsi Meet</strong><small>Video tertanam di aplikasi</small></article>
        <article class="rt-telehealth-stat"><span>Penyimpanan</span><strong>Lokal</strong><small>Belum tersimpan di server</small></article>
      </div>
      <section class="rt-telehealth-card">
        <div class="rt-telehealth-card-title"><div><h3>Buat ruang video uji coba</h3><p>Gunakan identitas dummy selama pengujian.</p></div><span class="rt-telehealth-chip">Jitsi Meet</span></div>
        <form data-session-form class="rt-telehealth-form">
          <label>Nama peserta dummy<input name="clientName" maxlength="80" autocomplete="off" placeholder="Contoh: Peserta Uji 01" required></label>
          <label>Kode uji coba<input name="clientId" maxlength="40" autocomplete="off" placeholder="Contoh: TEST-001" required></label>
          <label>Tanggal uji coba<input name="date" type="date" required></label>
          <label>Waktu uji coba<input name="time" type="time" required></label>
          <label>Durasi rencana<select name="duration"><option value="30">30 menit</option><option value="45" selected>45 menit</option><option value="60">60 menit</option><option value="90">90 menit</option></select></label>
          <div class="rt-telehealth-actions rt-telehealth-wide"><button type="submit">Buat ruang video</button><span data-status role="status" aria-live="polite"></span></div>
        </form>
      </section>
      <section class="rt-telehealth-card">
        <div class="rt-telehealth-card-title"><div><h3>Daftar ruang uji coba</h3><p>Ruang dibuat dengan nama acak, tanpa data pribadi pada nama ruang.</p></div></div>
        <div class="rt-telehealth-empty" data-empty><span aria-hidden="true">◷</span><strong>Belum ada ruang</strong><p>Buat ruang uji coba untuk memulai.</p></div>
        <div class="rt-telehealth-list" data-list></div>
      </section>
      <section class="rt-telehealth-card rt-telehealth-video-card" data-video-card hidden>
        <div class="rt-telehealth-card-title"><div><h3 data-video-title>Ruang video</h3><p data-video-status role="status" aria-live="polite">Menyiapkan koneksi…</p></div><button type="button" class="rt-telehealth-close" data-close-video>Tutup video</button></div>
        <div class="rt-telehealth-video" data-video-host></div>
      </section>`;
    const form=root.querySelector("[data-session-form]");
    const list=root.querySelector("[data-list]");
    const empty=root.querySelector("[data-empty]");
    const status=root.querySelector("[data-status]");
    const videoCard=root.querySelector("[data-video-card]");
    const videoHost=root.querySelector("[data-video-host]");
    const videoStatus=root.querySelector("[data-video-status]");
    const sessions=[];
    let activeApi=null;
    const disposeVideo=()=>{
      if(activeApi){try{activeApi.dispose();}catch(_){}activeApi=null;}
      videoHost.replaceChildren();
      videoCard.hidden=true;
    };
    const render=()=>{
      root.querySelector("[data-count]").textContent=String(sessions.length);
      empty.hidden=sessions.length>0;
      list.replaceChildren();
      sessions.forEach((item,index)=>{
        const card=document.createElement("article");
        card.className="rt-telehealth-session";
        card.innerHTML=`<div><strong>${esc(item.clientName)}</strong><span>${esc(item.clientId)} · Jitsi Meet</span><small>${esc(item.date)} · ${esc(item.time)} · ${esc(item.duration)} menit</small></div><div class="rt-telehealth-session-actions"><button type="button" data-join="${index}">Masuk video</button><button type="button" data-copy="${index}">Salin tautan undangan</button><button type="button" data-remove="${index}" aria-label="Hapus ruang">Hapus</button></div>`;
        list.appendChild(card);
      });
    };
    const joinRoom=async item=>{
      disposeVideo();
      videoCard.hidden=false;
      root.querySelector("[data-video-title]").textContent="Ruang video uji coba";
      videoStatus.textContent="Memuat layanan video Jitsi…";
      try{
        const ExternalAPI=await loadJitsiApi();
        if(!root.isConnected) return;
        activeApi=new ExternalAPI("meet.jit.si",{
          roomName:item.roomName,
          parentNode:videoHost,
          width:"100%",
          height:"100%",
          userInfo:{displayName:"Peserta Uji RuangTeduh"},
          configOverwrite:{
            prejoinPageEnabled:true,
            enableWelcomePage:false,
            disableDeepLinking:true,
            startWithAudioMuted:true,
            startWithVideoMuted:true,
            subject:"Ruang video uji coba RuangTeduh"
          },
          interfaceConfigOverwrite:{
            APP_NAME:"RuangTeduh — Uji Coba",
            MOBILE_APP_PROMO:false,
            SHOW_JITSI_WATERMARK:false,
            SHOW_BRAND_WATERMARK:false,
            SHOW_POWERED_BY:false
          }
        });
        activeApi.addEventListener("videoConferenceJoined",()=>{videoStatus.textContent="Terhubung. Pastikan hanya peserta uji coba yang bergabung.";});
        activeApi.addEventListener("readyToClose",()=>{videoStatus.textContent="Ruang video telah ditutup.";disposeVideo();});
        activeApi.addEventListener("participantRoleChanged",event=>{if(event.role==="moderator")videoStatus.textContent="Anda menjadi moderator ruang uji coba.";});
        videoStatus.textContent="Ruang video dimuat. Izinkan kamera dan mikrofon bila diminta.";
      }catch(error){
        videoStatus.textContent=error.message||"Video tidak dapat dimuat. Periksa koneksi dan coba kembali.";
      }
    };
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form).entries());
      if(!/^[A-Za-z0-9_-]{2,40}$/.test(data.clientId.trim())){status.textContent="Kode uji coba hanya boleh berisi huruf, angka, garis bawah, dan tanda hubung.";return;}
      if(!data.clientName.trim()){status.textContent="Masukkan nama peserta dummy.";return;}
      const item={clientName:data.clientName.trim(),clientId:data.clientId.trim(),date:data.date,time:data.time,duration:data.duration,roomName:randomRoom()};
      sessions.push(item);
      render();form.reset();
      status.textContent="Ruang uji coba dibuat. Data tidak dikirim ke server RuangTeduh.";
    });
    list.addEventListener("click",async event=>{
      const join=event.target.closest("[data-join]");
      const copy=event.target.closest("[data-copy]");
      const remove=event.target.closest("[data-remove]");
      if(join){const item=sessions[Number(join.dataset.join)];if(item)await joinRoom(item);return;}
      if(copy){
        const item=sessions[Number(copy.dataset.copy)];
        if(!item)return;
        const url="https://meet.jit.si/"+encodeURIComponent(item.roomName);
        try{await navigator.clipboard.writeText(url);status.textContent="Tautan ruang uji coba disalin. Bagikan hanya untuk pengujian."; }
        catch(_){status.textContent="Clipboard tidak tersedia. Buka ruang video lalu salin tautan dari Jitsi.";}
        return;
      }
      if(remove){const index=Number(remove.dataset.remove);if(sessions[index]&&activeApi&&videoCard.hidden===false)disposeVideo();sessions.splice(index,1);render();}
    });
    root.querySelector("[data-close-video]").addEventListener("click",disposeVideo);
    render();
    return root;
  }
  window.RuangTeduhTelehealth={createDashboardPanel};
})();