(() => {
  "use strict";
  const API = "/api/telecounseling";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateLabel = value => { try { return new Intl.DateTimeFormat("id-ID",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Jakarta"}).format(new Date(value)); } catch (_) { return value || "—"; } };
  async function request(path, options={}) {
    const response = await fetch(API+path,{credentials:"same-origin",cache:"no-store",...options,headers:{"Content-Type":"application/json",...(options.headers||{})}});
    const data = await response.json().catch(()=>({ok:false,message:"Respons server tidak dapat dibaca."}));
    if (!response.ok || data.ok === false) { const error=new Error(data.message||"Permintaan gagal."); error.data=data; throw error; }
    return data;
  }
  function mount(root) {
    if (root.dataset.telecounselingMounted==="true") return;
    root.dataset.telecounselingMounted="true";
    root.innerHTML = `
      <section class="rounded-2xl border border-violet-100 bg-white p-4 sm:p-5 shadow-sm">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div><p class="text-xs font-semibold uppercase tracking-wider text-violet-600">Layanan konselor</p><h2 class="mt-1 text-xl font-bold text-slate-900">Telekonseling</h2><p class="mt-1 text-sm text-slate-600">Jadwalkan sesi Google Meet dan kirim undangan melalui WhatsApp.</p></div>
          <button type="button" data-connect class="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800">Hubungkan Google</button>
        </div>
        <p data-google-status class="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600" role="status">Memeriksa koneksi Google…</p>
      </section>
      <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <h3 class="font-bold text-slate-900">Buat jadwal baru</h3>
        <div class="mt-4 grid gap-3 sm:grid-cols-2">
          <label class="text-sm font-medium text-slate-700 sm:col-span-2">Pilih klien yang sudah terdaftar
            <select data-client class="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm"><option value="">Memuat daftar klien…</option></select>
          </label>
          <label class="text-sm font-medium text-slate-700 sm:col-span-2">Nomor WhatsApp klien
            <div class="mt-1 flex gap-2"><input data-phone type="tel" inputmode="tel" autocomplete="off" placeholder="08xxxxxxxxxx / 628xxxxxxxxxx" class="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-3 text-sm"/><button data-save-phone type="button" class="shrink-0 rounded-xl border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-800">Simpan</button></div>
            <span class="mt-1 block text-xs font-normal text-slate-500">Hanya tersimpan di ruang kerja konselor.</span>
          </label>
          <label class="text-sm font-medium text-slate-700">Tanggal & waktu mulai (WIB)<input data-start type="datetime-local" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"/></label>
          <label class="text-sm font-medium text-slate-700">Tanggal & waktu selesai (WIB)<input data-end type="datetime-local" class="mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-sm"/></label>
        </div>
        <p data-status class="mt-3 text-sm text-slate-600" role="status" aria-live="polite"></p>
        <button data-create type="button" class="mt-3 w-full rounded-xl bg-violet-700 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-violet-800">Buat Tautan Google Meet</button>
        <a data-whatsapp target="_blank" rel="noopener noreferrer" hidden class="mt-3 block rounded-xl bg-emerald-600 px-4 py-3 text-center text-sm font-bold text-white">Buka WhatsApp & Kirim Undangan</a>
      </section>
      <section class="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
        <div class="flex items-center justify-between gap-2"><h3 class="font-bold text-slate-900">Riwayat telekonseling</h3><button data-refresh type="button" class="text-xs font-semibold text-violet-700">Muat ulang</button></div>
        <div data-history class="mt-3 space-y-3"><p class="text-sm text-slate-500">Memuat riwayat…</p></div>
      </section>`;
    const $ = selector => root.querySelector(selector);
    const status = message => { $("[data-status]").textContent=message; };
    let clients=[];
    async function loadClients() {
      const select=$("[data-client]");
      try {
        const response=await fetch("/api/clients",{credentials:"same-origin",cache:"no-store"});
        const data=await response.json();
        if(!response.ok||data.ok===false) throw new Error(data.message||"Daftar klien gagal dimuat.");
        clients=Array.isArray(data.clients)?data.clients:Array.isArray(data.records)?data.records:[];
        select.innerHTML='<option value="">Pilih klien…</option>'+clients.map(c=>'<option value="'+esc(c.clientId)+'">'+esc(c.clientName||"Klien")+" · "+esc(c.clientId)+'</option>').join("");
        if(!clients.length) select.innerHTML='<option value="">Belum ada klien terdaftar</option>';
      } catch(error) { select.innerHTML='<option value="">Gagal memuat klien</option>'; status(error.message); }
    }
    async function loadContact() {
      const id=$("[data-client]").value; $("[data-phone]").value="";
      if(!id) return;
      try { const data=await request("/contact?clientId="+encodeURIComponent(id)); $("[data-phone]").value=data.contact?.whatsapp||""; }
      catch(error) { status(error.message); }
    }
    async function loadGoogle() {
      const el=$("[data-google-status]");
      try { const data=await request("/google/status"); el.textContent=data.connected?"Akun Google konselor sudah terhubung.":"Akun Google belum terhubung. Hubungkan sebelum membuat jadwal."; }
      catch(error) { el.textContent=error.message; }
    }
    async function loadHistory() {
      const host=$("[data-history]");
      try {
        const data=await request("/schedules");
        if(!data.schedules.length){host.innerHTML='<p class="text-sm text-slate-500">Belum ada jadwal telekonseling.</p>';return;}
        host.innerHTML=data.schedules.map(item=>'<article class="rounded-xl border border-slate-200 p-3"><div class="flex flex-wrap items-start justify-between gap-2"><div><p class="font-semibold text-slate-900">'+esc(item.clientName)+'</p><p class="mt-1 text-xs text-slate-600">'+esc(dateLabel(item.startAt))+' – '+esc(dateLabel(item.endAt))+' WIB</p></div><span class="rounded-full px-2.5 py-1 text-xs font-semibold '+(item.status==="Dibatalkan"?"bg-slate-100 text-slate-600":"bg-emerald-50 text-emerald-700")+'">'+esc(item.status)+'</span></div>'+(item.meetUrl?'<a class="mt-2 inline-block break-all text-xs font-semibold text-violet-700 underline" target="_blank" rel="noopener" href="'+esc(item.meetUrl)+'">Buka Google Meet</a>':item.status==="Menunggu Tautan Meet"?'<button type="button" data-refresh-meet="'+esc(item.id)+'" class="mt-2 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-800">Periksa tautan Meet</button>':'<p class="mt-2 text-xs text-amber-700">Tautan Meet belum tersedia.</p>')+(item.status!=="Dibatalkan"?'<button type="button" data-cancel="'+esc(item.id)+'" class="mt-3 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">Batalkan jadwal</button>':'')+'</article>').join("");
      } catch(error) { host.innerHTML='<p class="text-sm text-rose-700">'+esc(error.message)+'</p>'; }
    }
    $("[data-client]").addEventListener("change",loadContact);
    $("[data-save-phone]").addEventListener("click",async()=>{
      const clientId=$("[data-client]").value;if(!clientId){status("Pilih klien terlebih dahulu.");return;}
      try{await request("/contact",{method:"POST",body:JSON.stringify({clientId,whatsapp:$("[data-phone]").value})});status("Nomor WhatsApp tersimpan secara privat.");}
      catch(error){status(error.message);}
    });
    $("[data-connect]").addEventListener("click",()=>{location.href=API+"/google/connect";});
    $("[data-create]").addEventListener("click",async()=>{
      const clientId=$("[data-client]").value,startAt=$("[data-start]").value,endAt=$("[data-end]").value;
      $("[data-whatsapp]").hidden=true;
      if(!clientId||!startAt||!endAt){status("Pilih klien dan lengkapi waktu mulai serta selesai.");return;}
      const button=$("[data-create]");button.disabled=true;button.textContent="Membuat jadwal…";
      try{
        if($("[data-phone]").value.trim()) await request("/contact",{method:"POST",body:JSON.stringify({clientId,whatsapp:$("[data-phone]").value})});
        const data=await request("/schedules",{method:"POST",body:JSON.stringify({clientId,startAt,endAt})});
        $("[data-whatsapp]").href=data.whatsappUrl;$("[data-whatsapp]").hidden=false;
        status("Jadwal dan tautan Google Meet berhasil dibuat. Periksa undangan sebelum mengirimkannya.");
        await loadHistory();
      }catch(error){
        if(error.data?.code==="MEET_PENDING"){status("Jadwal kalender sudah tercatat. Google masih menyiapkan tautan Meet; gunakan Periksa tautan Meet pada riwayat, jangan membuat jadwal ulang.");await loadHistory();}
        else status(error.message+(error.data?.code==="GOOGLE_SETUP_REQUIRED"?" Buka konfigurasi Worker Secrets terlebih dahulu.":""));
      }
      finally{button.disabled=false;button.textContent="Buat Tautan Google Meet";}
    });
    $("[data-refresh]").addEventListener("click",loadHistory);
    $("[data-history]").addEventListener("click",async event=>{
      const refresh=event.target.closest("[data-refresh-meet]");
      if(refresh){
        refresh.disabled=true;
        try{
          const data=await request("/schedules/"+encodeURIComponent(refresh.dataset.refreshMeet)+"/refresh",{method:"POST",body:"{}"});
          if(data.whatsappUrl){$("[data-whatsapp]").href=data.whatsappUrl;$("[data-whatsapp]").hidden=false;}
          await loadHistory();status("Tautan Google Meet sudah diperbarui.");
        }catch(error){refresh.disabled=false;status(error.message);}
        return;
      }
      const button=event.target.closest("[data-cancel]");if(!button)return;
      if(!confirm("Batalkan jadwal ini? Riwayat tetap disimpan dengan status Dibatalkan."))return;
      button.disabled=true;
      try{await request("/schedules/"+encodeURIComponent(button.dataset.cancel)+"/cancel",{method:"POST",body:"{}"});await loadHistory();status("Jadwal dibatalkan dan riwayat tetap tersimpan.");}
      catch(error){button.disabled=false;status(error.message);}
    });
    loadClients();loadGoogle();loadHistory();
  }
  function scan(){const root=document.getElementById("telecounseling-panel");if(root)mount(root);}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",scan,{once:true});else scan();
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
  if(new URLSearchParams(location.search).get("telecounseling")==="google-connected"){history.replaceState(null,"",location.pathname);setTimeout(scan,300);}
})();