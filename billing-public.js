(() => {
  const token=new URLSearchParams(location.search).get("t")||"";
  const status=document.querySelector("[data-status]"),details=document.querySelector("[data-details]"),pay=document.querySelector("[data-pay]");
  const money=value=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value)||0);
  const fail=message=>{document.querySelector("h1").textContent="Invoice tidak tersedia";status.textContent=message;};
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
    const onlineEnabled=config.ok===true&&config.onlineEnabled===true;
    details.hidden=false;pay.hidden=paid||cancelled||activePayment||!onlineEnabled;
    if(activePayment)document.querySelector("[data-payment-status]").textContent="Pembayaran sedang diproses atau menunggu verifikasi pengelola.";
    else if(!onlineEnabled&&!paid&&!cancelled)document.querySelector("[data-payment-status]").textContent="Pembayaran online belum diaktifkan. Silakan hubungi pengelola untuk pembayaran manual.";
    pay.addEventListener("click",async()=>{pay.disabled=true;pay.textContent="Menyiapkan pembayaran…";try{const response=await fetch("/api/billing/public/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token})});const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.message||"Pembayaran online belum tersedia.");location.assign(data.redirectUrl);}catch(error){status.textContent=error.message;pay.disabled=false;pay.textContent="Coba bayar online";}});
  }).catch(error=>fail(error.message));
})();