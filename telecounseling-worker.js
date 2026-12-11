const TZ = "Asia/Jakarta";
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type":"application/json; charset=utf-8", "Cache-Control":"no-store", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff" }
});
const randomId = (bytes = 18) => {
  const value = new Uint8Array(bytes); crypto.getRandomValues(value);
  return btoa(String.fromCharCode(...value)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
};
const b64 = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const unb64 = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
const safeJson = async request => { try { return await request.json(); } catch (_) { return null; } };
const cleanPhone = value => {
  let digits = String(value || "").replace(/[^0-9]/g,"");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  if (digits.startsWith("8")) digits = "62" + digits;
  return /^62[0-9]{8,13}$/.test(digits) ? digits : "";
};
const validLocalDateTime = value => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return false;
  const date = new Date(value + ":00+07:00");
  if (!Number.isFinite(date.getTime())) return false;
  const parts = new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(date);
  const values = Object.fromEntries(parts.map(part=>[part.type,part.value]));
  return value === values.year+"-"+values.month+"-"+values.day+"T"+values.hour+":"+values.minute;
};
const isoWib = value => value + ":00+07:00";
async function encryptionKey(secret) {
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt","decrypt"]);
}
async function seal(value, secret) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await encryptionKey(secret);
  const cipher = await crypto.subtle.encrypt({name:"AES-GCM",iv},key,new TextEncoder().encode(value));
  return JSON.stringify({v:1,iv:b64(iv),data:b64(cipher)});
}
async function unseal(value, secret) {
  const item = JSON.parse(value);
  if (item.v !== 1) throw new Error("Format token tidak didukung");
  const key = await encryptionKey(secret);
  const plain = await crypto.subtle.decrypt({name:"AES-GCM",iv:unb64(item.iv)},key,unb64(item.data));
  return new TextDecoder().decode(plain);
}
async function googleToken(env) {
  const stored = await env.ASESMEN_KV.get("telecounseling:google-token");
  if (!stored) return null;
  const token = JSON.parse(await unseal(stored, env.TELECOUNSELING_ENCRYPTION_KEY));
  if (token.access_token && token.expires_at > Date.now() + 60000) return token.access_token;
  if (!token.refresh_token) throw new Error("Akun Google perlu dihubungkan ulang.");
  const form = new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,refresh_token:token.refresh_token,grant_type:"refresh_token"});
  const response = await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form});
  const fresh = await response.json();
  if (!response.ok || !fresh.access_token) throw new Error("Pembaruan akses Google gagal.");
  const next = {...token,...fresh,refresh_token:token.refresh_token,expires_at:Date.now()+Number(fresh.expires_in||3600)*1000};
  await env.ASESMEN_KV.put("telecounseling:google-token",await seal(JSON.stringify(next),env.TELECOUNSELING_ENCRYPTION_KEY));
  return next.access_token;
}
async function googleRequest(env, path, options = {}) {
  const access = await googleToken(env);
  if (!access) throw new Error("Hubungkan akun Google konselor terlebih dahulu.");
  const response = await fetch("https://www.googleapis.com/calendar/v3"+path,{...options,headers:{Authorization:"Bearer "+access,"Content-Type":"application/json",...(options.headers||{})}});
  const data = await response.json().catch(()=>({}));
  if (!response.ok) throw new Error(data.error?.message || "Google Calendar menolak permintaan.");
  return data;
}
export function createTelecounselingApi({authenticateCounselor, validClientId, appendClinicalAudit}) {
  return {
    async handle(request, url, env) {
      const path = url.pathname;
      if (path === "/api/telecounseling/google/callback" && request.method === "GET") {
        const state = url.searchParams.get("state") || "", code = url.searchParams.get("code") || "";
        if (!/^[A-Za-z0-9_-]{24,64}$/.test(state) || !code) return new Response("Otorisasi Google tidak valid.",{status:400});
        const callbackActor = await authenticateCounselor(request,env);\n        if (!callbackActor) return new Response("Sesi konselor tidak valid. Masuk kembali lalu hubungkan akun Google.",{status:401});\n        const raw = await env.ASESMEN_KV.get("telecounseling:oauth-state:"+state);
        if (!raw) return new Response("Sesi otorisasi kedaluwarsa. Silakan ulangi dari aplikasi konselor.",{status:400});
        await env.ASESMEN_KV.delete("telecounseling:oauth-state:"+state);
        const {redirectUri,actor:expectedActor} = JSON.parse(raw);\n        if (String(callbackActor.user||"") !== String(expectedActor||"")) return new Response("Akun konselor berubah selama otorisasi. Ulangi proses penghubungan Google.",{status:403});
        const form = new URLSearchParams({code,client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,redirect_uri:redirectUri,grant_type:"authorization_code"});
        const response = await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:form});
        const token = await response.json();
        if (!response.ok || !token.refresh_token) return new Response("Google tidak memberikan izin kalender offline. Cabut akses aplikasi di akun Google lalu hubungkan kembali.",{status:400});
        token.expires_at = Date.now()+Number(token.expires_in||3600)*1000;
        await env.ASESMEN_KV.put("telecounseling:google-token",await seal(JSON.stringify(token),env.TELECOUNSELING_ENCRYPTION_KEY));
        return Response.redirect(new URL("/?telecounseling=google-connected",url.origin).toString(),303);
      }
      const actor = await authenticateCounselor(request,env);
      if (!actor) return json({ok:false,message:"Autentikasi konselor diperlukan."},401);
      if (path === "/api/telecounseling/google/connect" && request.method === "GET") {
        if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.TELECOUNSELING_ENCRYPTION_KEY) return json({ok:false,code:"GOOGLE_SETUP_REQUIRED",message:"Konfigurasi GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, dan TELECOUNSELING_ENCRYPTION_KEY belum lengkap di Worker Secrets."},503);
        const state = randomId(24), redirectUri = new URL("/api/telecounseling/google/callback",url.origin).toString();
        await env.ASESMEN_KV.put("telecounseling:oauth-state:"+state,JSON.stringify({redirectUri,createdAt:Date.now(),actor:String(actor.user||"counselor")}),{expirationTtl:600});
        const params = new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,redirect_uri:redirectUri,response_type:"code",scope:"https://www.googleapis.com/auth/calendar.events",access_type:"offline",prompt:"consent",state});
        return Response.redirect("https://accounts.google.com/o/oauth2/v2/auth?"+params.toString(),302);
      }
      if (path === "/api/telecounseling/google/status" && request.method === "GET") {
        return json({ok:true,connected:Boolean(await env.ASESMEN_KV.get("telecounseling:google-token"))});
      }
      if (path === "/api/telecounseling/contact" && ["GET","POST"].includes(request.method)) {
        const body = request.method === "POST" ? await safeJson(request) : null;
        const clientId = String(body?.clientId || url.searchParams.get("clientId") || "").trim();
        if (!validClientId(clientId)) return json({ok:false,message:"ID klien tidak valid."},400);
        const clientRaw = await env.ASESMEN_KV.get("client:"+clientId);
        if (!clientRaw) return json({ok:false,message:"Klien tidak ditemukan."},404);
        const key = "telecounseling:contact:"+clientId;
        if (request.method === "GET") {
          const contact = await env.ASESMEN_KV.get(key,{type:"json"});
          return json({ok:true,contact:contact||{whatsapp:""}});
        }
        const phone = cleanPhone(body?.whatsapp);
        if (!phone) return json({ok:false,message:"Nomor WhatsApp tidak valid. Gunakan nomor Indonesia yang aktif."},422);
        await env.ASESMEN_KV.put(key,JSON.stringify({whatsapp:phone,updatedAt:new Date().toISOString(),updatedBy:String(actor.user||"konselor").slice(0,100)}));
        await appendClinicalAudit(env,clientId,actor,"telecounseling_contact_updated",["whatsapp_contact_updated"]);
        return json({ok:true,contact:{whatsapp:phone}});
      }
      if (path === "/api/telecounseling/schedules" && request.method === "GET") {
        const page = await env.ASESMEN_KV.list({prefix:"telecounseling:schedule:",limit:1000});
        const records = [];
        for (const item of page.keys||[]) {
          const record = await env.ASESMEN_KV.get(item.name,{type:"json"});
          if (record) records.push(record);
        }
        records.sort((a,b)=>String(b.startAt).localeCompare(String(a.startAt)));
        return json({ok:true,schedules:records});
      }
      if (path === "/api/telecounseling/schedules" && request.method === "POST") {
        const body = await safeJson(request);
        const clientId = String(body?.clientId||"").trim();
        if (!validClientId(clientId) || !validLocalDateTime(body?.startAt) || !validLocalDateTime(body?.endAt)) return json({ok:false,message:"Klien, tanggal, dan waktu wajib valid."},400);
        const start = new Date(isoWib(body.startAt)), end = new Date(isoWib(body.endAt));
        if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end<=start || start<Date.now()-60000 || end-start>8*60*60*1000) return json({ok:false,message:"Rentang waktu tidak valid. Waktu akhir harus setelah waktu mulai dan durasi maksimal 8 jam."},422);
        const clientRaw = await env.ASESMEN_KV.get("client:"+clientId);
        if (!clientRaw) return json({ok:false,message:"Klien tidak ditemukan."},404);
        const client = JSON.parse(clientRaw);
        const contact = await env.ASESMEN_KV.get("telecounseling:contact:"+clientId,{type:"json"});
        if (!contact?.whatsapp) return json({ok:false,message:"Simpan nomor WhatsApp klien terlebih dahulu."},422);
        const id = randomId(18), startAt=isoWib(body.startAt), endAt=isoWib(body.endAt);
        let event;
        try {
          event = await googleRequest(env,"/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all",{method:"POST",body:JSON.stringify({
            summary:"Telekonseling",
            description:"Sesi telekonseling melalui Google Meet. Dibuat dari Asesmen Klinis.",
            start:{dateTime:startAt,timeZone:TZ},end:{dateTime:endAt,timeZone:TZ},
            conferenceData:{createRequest:{requestId:id,conferenceSolutionKey:{type:"hangoutsMeet"}}}
          })});
        } catch(error) { return json({ok:false,message:String(error.message||"Gagal membuat jadwal Google Meet.")},502); }
        let meetUrl = event.hangoutLink || "";
        if (!meetUrl && event.id) {
          for (let i=0;i<4&&!meetUrl;i++) {
            await new Promise(resolve=>setTimeout(resolve,700));
            try { const refreshed=await googleRequest(env,"/calendars/primary/events/"+encodeURIComponent(event.id)); meetUrl=refreshed.hangoutLink||""; event=refreshed; } catch (_) {}
          }
        }
        if (!meetUrl) {
          await env.ASESMEN_KV.put("telecounseling:schedule:"+id,JSON.stringify({id,clientId,clientName:client.clientName||"Klien",startAt,endAt,eventId:event.id||"",meetUrl:"",status:"Menunggu Tautan Meet",createdAt:new Date().toISOString(),createdBy:String(actor.user||"konselor")}));
          return json({ok:false,code:"MEET_PENDING",message:"Acara kalender sudah dibuat, tetapi Google belum mengembalikan tautan Meet. Periksa riwayat jadwal sebelum mencoba membuat ulang.",scheduleId:id},202);
        }
        const record={id,clientId,clientName:client.clientName||"Klien",startAt,endAt,eventId:event.id,meetUrl,status:"Terjadwal",createdAt:new Date().toISOString(),createdBy:String(actor.user||"konselor")};
        await env.ASESMEN_KV.put("telecounseling:schedule:"+id,JSON.stringify(record));
        await appendClinicalAudit(env,clientId,actor,"telecounseling_scheduled",["schedule_id:"+id]);
        const displayDate = new Intl.DateTimeFormat("id-ID",{dateStyle:"full",timeZone:TZ}).format(start);
        const displayTime = new Intl.DateTimeFormat("id-ID",{hour:"2-digit",minute:"2-digit",timeZone:TZ}).format(start)+"–"+new Intl.DateTimeFormat("id-ID",{hour:"2-digit",minute:"2-digit",timeZone:TZ}).format(end)+" WIB";
        const message = "Halo "+record.clientName+", berikut undangan telekonseling Anda.\nTanggal: "+displayDate+"\nWaktu: "+displayTime+"\nGoogle Meet: "+meetUrl+"\nMohon bergabung tepat waktu. Terima kasih.";
        return json({ok:true,schedule:record,whatsappUrl:"https://wa.me/"+contact.whatsapp+"?text="+encodeURIComponent(message)});
      }
      const refreshMatch = path.match(/^\/api\/telecounseling\/schedules\/([A-Za-z0-9_-]{12,64})\/refresh$/);
      if (refreshMatch && request.method === "POST") {
        const key="telecounseling:schedule:"+refreshMatch[1], record=await env.ASESMEN_KV.get(key,{type:"json"});
        if (!record) return json({ok:false,message:"Jadwal tidak ditemukan."},404);
        if (record.status==="Dibatalkan") return json({ok:false,message:"Jadwal ini sudah dibatalkan."},409);
        if (record.meetUrl) return json({ok:true,schedule:record});
        try {
          const event=await googleRequest(env,"/calendars/primary/events/"+encodeURIComponent(record.eventId));
          if (!event.hangoutLink) return json({ok:false,code:"MEET_PENDING",message:"Google masih menyiapkan tautan Meet. Coba periksa kembali sebentar lagi."},409);
          record.meetUrl=event.hangoutLink;record.status="Terjadwal";record.meetLinkUpdatedAt=new Date().toISOString();
          await env.ASESMEN_KV.put(key,JSON.stringify(record));
          const contact=await env.ASESMEN_KV.get("telecounseling:contact:"+record.clientId,{type:"json"});
          const start=new Date(record.startAt);
          const displayDate=new Intl.DateTimeFormat("id-ID",{dateStyle:"full",timeZone:TZ}).format(start);
          const displayTime=new Intl.DateTimeFormat("id-ID",{hour:"2-digit",minute:"2-digit",timeZone:TZ}).format(start)+" WIB";
          const message="Halo "+record.clientName+", berikut undangan telekonseling Anda.\nTanggal: "+displayDate+"\nWaktu: "+displayTime+"\nGoogle Meet: "+record.meetUrl+"\nMohon bergabung tepat waktu. Terima kasih.";
          await appendClinicalAudit(env,record.clientId,actor,"telecounseling_meet_link_retrieved",["schedule_id:"+record.id]);
          return json({ok:true,schedule:record,whatsappUrl:contact?.whatsapp?"https://wa.me/"+contact.whatsapp+"?text="+encodeURIComponent(message):""});
        } catch(error) { return json({ok:false,message:String(error.message||"Tautan Meet belum dapat diperiksa.")},502); }
      }
      const cancelMatch = path.match(/^\/api\/telecounseling\/schedules\/([A-Za-z0-9_-]{12,64})\/cancel$/);
      if (cancelMatch && request.method === "POST") {
        const key="telecounseling:schedule:"+cancelMatch[1], record=await env.ASESMEN_KV.get(key,{type:"json"});
        if (!record) return json({ok:false,message:"Jadwal tidak ditemukan."},404);
        if (record.status==="Dibatalkan") return json({ok:true,schedule:record});
        try { if(record.eventId) await googleRequest(env,"/calendars/primary/events/"+encodeURIComponent(record.eventId),{method:"DELETE"}); }
        catch(error) { return json({ok:false,message:"Google Calendar gagal membatalkan acara. Riwayat belum diubah: "+String(error.message||"")},502); }
        record.status="Dibatalkan";record.cancelledAt=new Date().toISOString();record.cancelledBy=String(actor.user||"konselor");
        await env.ASESMEN_KV.put(key,JSON.stringify(record));
        await appendClinicalAudit(env,record.clientId,actor,"telecounseling_cancelled",["schedule_id:"+record.id]);
        return json({ok:true,schedule:record});
      }
      return json({ok:false,message:"Rute telekonseling tidak ditemukan."},404);
    }
  };
}
