(() => {
  const token=new URLSearchParams(location.search).get("t")||"";
  const status=document.querySelector("[data-status]"),details=document.querySelector("[data-details]"),pay=document.querySelector("[data-pay]");
  const money=value=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value)||0);
  const fail=message=>{document.querySelector("h1").textContent="Invoice tidak tersedia";status.textContent=message;};
  const loadSnap=config=>new Promise((resolve,reject)=>{
    if(window.snap&&typeof window.snap.pay==="function"){resolve();return;}
    const script=document.createElement("script");
    script.src=config.snapJsUrl+"?client-key="+encodeURIComponent(config.clientKey);
    script.async=true;
    script.onload=()=>window.snap&&typeof window.snap.pay==="function"?resolve():reject(new Error("Komponen pembayaran Midtrans tidak dapat dimuat."));
    script.onerror=()=>reject(new Error("Gagal memuat layanan pembayaran Midtrans. Periksa koneksi internet."));
    document.head.appendChild(script);
  });
  if(!/^[A-Za-z0-9_-]{40,60}$/.test(token)){fail("Tautan invoice tidak valid.");return;}
  fetch("/api/billing/public?t="+encodeURIComponent(token),{cache:"no-store"}).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.message||"Invoice tidak ditemukan.");return data.invoice;}).then(async invoice=>{
    document.querySelector("h1").textContent="Invoice "+invoice.id;
    status.textContent="Informasi tagihan RuangTeduh.";
    document.querySelector("[data-id]").textContent=invoice.id;
    document.querySelector("[data-client]").textContent=invoice.clientName||"Klien";
    document.querySelector("[data-description]").textContent=invoice.description;
    document.querySelector("[data-due]").textContent=invoice.dueDate;
    document.querySelector("[data-amount]").textContent=money(invoice.amount);
    const paid=invoice.status==="paid",cancelled=invoice.status==="cancelled",activePayment=(invoice.payments||[]).some(item=>item.status==="pending"||item.status==="pending_verification");
    document.querySelector("[data-payment-status]").textContent=paid?"Pembayaran telah lunas.":cancelled?"Invoice telah dibatalkan.":"Status: menunggu pembayaran.";
    const configResponse=await fetch("/api/billing/config",{cache:"no-store"}).catch(()=>null);
    const config=configResponse&&configResponse.ok?await configResponse.json().catch(()=>({})):{};
    let onlineEnabled=config.ok===true&&config.onlineEnabled===true&&typeof config.clientKey==="string"&&config.clientKey.length>0&&typeof config.snapJsUrl==="string";
    if(onlineEnabled){
      try{await loadSnap(config);}catch(error){onlineEnabled=false;status.textContent=error.message;}
    }
    details.hidden=false;
    pay.hidden=paid||cancelled||activePayment||!onlineEnabled;
    if(activePayment)document.querySelector("[data-payment-status]").textContent="Pembayaran sedang diproses atau menunggu verifikasi pengelola.";
    else if(!onlineEnabled&&!paid&&!cancelled)document.querySelector("[data-payment-status]").textContent="Pembayaran online belum siap. Silakan hubungi pengelola untuk pembayaran manual.";
    pay.addEventListener("click",async()=>{
      pay.disabled=true;pay.textContent="Menyiapkan pembayaran…";
      try{
        const response=await fetch("/api/billing/public/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});
        const data=await response.json().catch(()=>({}));
        if(!response.ok||!data.ok)throw new Error(data.message||"Pembayaran online belum tersedia.");
        if(!window.snap||typeof window.snap.pay!=="function"||!data.token)throw new Error("Token atau komponen Snap tidak tersedia. Silakan muat ulang halaman.");
        pay.textContent="Menunggu pembayaran…";
        window.snap.pay(data.token,{
          onSuccess:()=>{document.querySelector("[data-payment-status]").textContent="Pembayaran berhasil diterima. Status lunas akan diperbarui setelah notifikasi Midtrans terverifikasi.";status.textContent="Terima kasih. Anda dapat menutup halaman ini.";pay.hidden=true;},
          onPending:()=>{document.querySelector("[data-payment-status]").textContent="Pembayaran sedang diproses. Status akan diperbarui setelah Midtrans mengirim notifikasi.";pay.disabled=false;pay.textContent="Lanjutkan pembayaran";},
          onError:()=>{status.textContent="Pembayaran belum berhasil. Silakan coba kembali atau gunakan metode pembayaran manual.";pay.disabled=false;pay.textContent="Coba bayar online";},
          onClose:()=>{status.textContent="Jendela pembayaran ditutup. Anda dapat melanjutkan pembayaran kapan saja.";pay.disabled=false;pay.textContent="Coba bayar online";}
        });
      }catch(error){status.textContent=error.message;pay.disabled=false;pay.textContent="Coba bayar online";}
    });
  }).catch(error=>fail(error.message));
})();
