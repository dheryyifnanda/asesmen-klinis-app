/* RuangTeduh Telehealth Session dashboard module.
 * Scheduling here is a UI workspace only; durable scheduling and authenticated
 * WebRTC signaling require a server-side integration and are intentionally not faked.
 */
(function(){
  "use strict";
  const esc = value => String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function createDashboardPanel(){
    const root=document.createElement("section");
    root.className="rt-telehealth";
    root.innerHTML=`
      <header class="rt-telehealth-header">
        <div><p class="rt-telehealth-eyebrow">RUANGTEDUH · LAYANAN KONSELING</p><h2>Telehealth Session</h2><p>Kelola informasi jadwal dan akses ruang konsultasi jarak jauh.</p></div>
        <span class="rt-telehealth-status"><i></i> Workspace aktif</span>
      </header>
      <div class="rt-telehealth-notice" role="note"><strong>Privasi sesi:</strong> gunakan tautan ruang konsultasi yang disetujui dan jangan membagikannya kepada pihak lain. Catatan klinis tetap disimpan melalui alur rekam klinis resmi.</div>
      <div class="rt-telehealth-grid">
        <article class="rt-telehealth-stat"><span>Jadwal sesi</span><strong data-count>0</strong><small>Sesi pada workspace ini</small></article>
        <article class="rt-telehealth-stat"><span>Menunggu dimulai</span><strong data-upcoming>0</strong><small>Belum ada jadwal tersimpan di server</small></article>
        <article class="rt-telehealth-stat"><span>Platform</span><strong>Eksternal</strong><small>Gunakan layanan video yang disetujui</small></article>
      </div>
      <section class="rt-telehealth-card">
        <div class="rt-telehealth-card-title"><div><h3>Informasi sesi baru</h3><p>Catat detail sesi dan tautan ruang konsultasi.</p></div><span class="rt-telehealth-chip">Penjadwalan</span></div>
        <form data-session-form class="rt-telehealth-form">
          <label>Nama klien<input name="clientName" maxlength="160" autocomplete="off" placeholder="Masukkan nama klien" required></label>
          <label>ID Klien<input name="clientId" maxlength="100" autocomplete="off" placeholder="Contoh: CLI-XXXXXXXX" required></label>
          <label>Tanggal sesi<input name="date" type="date" required></label>
          <label>Waktu sesi<input name="time" type="time" required></label>
          <label>Durasi<select name="duration"><option value="30">30 menit</option><option value="45" selected>45 menit</option><option value="60">60 menit</option><option value="90">90 menit</option></select></label>
          <label>Platform konsultasi<select name="platform"><option>Google Meet</option><option>Zoom</option><option>Microsoft Teams</option><option>Platform lain</option></select></label>
          <label class="rt-telehealth-wide">Tautan ruang konsultasi<input name="meetingUrl" type="url" placeholder="https://…" required></label>
          <p class="rt-telehealth-wide rt-telehealth-help">Masukkan tautan rapat yang telah dibuat di platform pilihan. Aplikasi belum membuat panggilan video/WebRTC secara mandiri.</p>
          <div class="rt-telehealth-actions rt-telehealth-wide"><button type="submit">Tambahkan ke daftar sesi</button><span data-status role="status" aria-live="polite"></span></div>
        </form>
      </section>
      <section class="rt-telehealth-card">
        <div class="rt-telehealth-card-title"><div><h3>Daftar sesi</h3><p>Daftar sementara pada halaman ini.</p></div></div>
        <div class="rt-telehealth-empty" data-empty><span aria-hidden="true">◷</span><strong>Belum ada sesi</strong><p>Isi formulir untuk menambahkan detail sesi ke daftar tampilan.</p></div>
        <div class="rt-telehealth-list" data-list></div>
      </section>`;
    const form=root.querySelector("[data-session-form]");
    const list=root.querySelector("[data-list]");
    const empty=root.querySelector("[data-empty]");
    const status=root.querySelector("[data-status]");
    const sessions=[];
    const render=()=>{
      root.querySelector("[data-count]").textContent=String(sessions.length);
      root.querySelector("[data-upcoming]").textContent=String(sessions.length);
      empty.hidden=sessions.length>0;
      list.replaceChildren();
      sessions.forEach((item,index)=>{
        const card=document.createElement("article");
        card.className="rt-telehealth-session";
        card.innerHTML=`<div><strong>${esc(item.clientName)}</strong><span>${esc(item.clientId)} · ${esc(item.platform)}</span><small>${esc(item.date)} · ${esc(item.time)} · ${esc(item.duration)} menit</small></div><div class="rt-telehealth-session-actions"><a href="${esc(item.meetingUrl)}" target="_blank" rel="noopener noreferrer">Buka ruang konsultasi ↗</a><button type="button" data-remove="${index}" aria-label="Hapus sesi">Hapus</button></div>`;
        list.appendChild(card);
      });
    };
    form.addEventListener("submit",event=>{
      event.preventDefault();
      const data=Object.fromEntries(new FormData(form).entries());
      let url;
      try{url=new URL(data.meetingUrl);if(url.protocol!=="https:")throw new Error();}catch(_){status.textContent="Tautan harus menggunakan HTTPS yang valid.";return;}
      if(!/^[A-Za-z0-9_-]{1,100}$/.test(data.clientId.trim())){status.textContent="Format ID Klien tidak valid.";return;}
      sessions.push({...data,clientName:data.clientName.trim(),clientId:data.clientId.trim(),meetingUrl:url.href});
      render();form.reset();status.textContent="Sesi ditambahkan ke daftar tampilan. Data belum disimpan ke server.";
    });
    list.addEventListener("click",event=>{
      const button=event.target.closest("[data-remove]");
      if(!button)return;
      sessions.splice(Number(button.dataset.remove),1);render();
    });
    render();
    return root;
  }
  window.RuangTeduhTelehealth={createDashboardPanel};
})();