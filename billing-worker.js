const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function money(value) { return Number.isSafeInteger(value) && value > 0 && value <= 1000000000; }
function clean(value, max = 180) { return String(value == null ? "" : value).trim().replace(/[<>\u0000-\u001f]/g, "").slice(0, max); }
async function sha512(value) {
  const digest = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
async function ledger(env, path, method = "GET", body) {
  if (!env.BILLING_LEDGER) throw new Error("BILLING_LEDGER binding belum dikonfigurasi.");
  const id = env.BILLING_LEDGER.idFromName("ruangteduh-billing-ledger");
  const stub = env.BILLING_LEDGER.get(id);
  return stub.fetch("https://billing-ledger.internal" + path, {
    method, headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
async function ledgerJson(env, path, method, body) {
  const response = await ledger(env, path, method, body);
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.ok) throw new Error(data.message || "Penyimpanan Billing gagal.");
  return data;
}

export function createBillingApi({ jsonResponse, readJson, authenticateCounselor, validClientId }) {
  async function handle(request, url, env) {
    const path = url.pathname;
    const method = request.method;

    if (path === "/api/billing/invoices" && method === "GET") {
      const actor = await authenticateCounselor(request, env);
      if (!actor) return jsonResponse({ ok: false, message: "Autentikasi konselor diperlukan." }, 401);
      try { return jsonResponse(await ledgerJson(env, "/invoices")); }
      catch (error) { return jsonResponse({ ok: false, message: error.message }, 503); }
    }

    if (path === "/api/billing/invoices" && method === "POST") {
      const actor = await authenticateCounselor(request, env);
      if (!actor) return jsonResponse({ ok: false, message: "Autentikasi konselor diperlukan." }, 401);
      const parsed = await readJson(request, 8192);
      if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
      const body = parsed.body || {};
      const clientId = clean(body.clientId, 40).toUpperCase();
      const clientNameInput = clean(body.clientName, 160);
      const description = clean(body.description, 180);
      const amount = Number(body.amount);
      const dueDate = clean(body.dueDate, 10);
      if (!validClientId(clientId)) return jsonResponse({ ok: false, message: "ID klien tidak valid." }, 400);
      if (!description) return jsonResponse({ ok: false, message: "Deskripsi layanan wajib diisi." }, 400);
      if (!money(amount)) return jsonResponse({ ok: false, message: "Nominal harus berupa Rupiah positif dan maksimal Rp1.000.000.000." }, 400);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate) || Number.isNaN(Date.parse(dueDate + "T00:00:00Z")) || new Date(dueDate + "T00:00:00Z").toISOString().slice(0, 10) !== dueDate) {
        return jsonResponse({ ok: false, message: "Tanggal jatuh tempo tidak valid." }, 400);
      }
      let client;
      try { client = JSON.parse(await env.ASESMEN_KV.get("client:" + clientId) || "null"); } catch (_) {}
      if (!client) return jsonResponse({ ok: false, message: "Klien tidak ditemukan pada database RuangTeduh." }, 404);
      const clientName = clean(client.clientName || clientNameInput, 160);
      if (!clientName) return jsonResponse({ ok: false, message: "Nama klien wajib diisi jika belum tersedia pada data klien." }, 400);
      const token = randomToken();
      const invoiceId = "INV-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + randomToken().slice(0, 8).toUpperCase();
      const invoice = {
        id: invoiceId, clientId, clientName,
        description, amount, currency: "IDR", dueDate,
        note: clean(body.note, 500), status: "pending",
        createdAt: new Date().toISOString(), createdBy: clean(actor.user || "konselor", 120),
        payments: []
      };
      try {
        await ledgerJson(env, "/invoices", "POST", { invoice, tokenHash: await sha256Hex(token) });
        const publicUrl = new URL("/billing.html?t=" + encodeURIComponent(token), request.url).toString();
        try { await env.ASESMEN_KV.put("audit:billing:" + invoiceId, JSON.stringify({ action: "create_invoice", actor: invoice.createdBy, at: invoice.createdAt, clientId })); } catch (_) {}
        return jsonResponse({ ok: true, invoice: { ...invoice, publicUrl }, publicUrl }, 201);
      } catch (error) { return jsonResponse({ ok: false, message: error.message }, 503); }
    }

    if (path === "/api/billing/config" && method === "GET") {
      return jsonResponse({ ok: true, onlineEnabled: Boolean(env.MIDTRANS_SERVER_KEY && env.MIDTRANS_SIGNATURE_KEY), manualEnabled: true });
    }

    if (path === "/api/billing/public" && method === "GET") {
      const token = clean(url.searchParams.get("t"), 100);
      if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return jsonResponse({ ok: false, message: "Tautan invoice tidak valid." }, 400);
      try {
        const data = await ledgerJson(env, "/public?hash=" + encodeURIComponent(await sha256Hex(token)));
        return jsonResponse({ ok: true, invoice: data.invoice });
      } catch (error) { return jsonResponse({ ok: false, message: error.message || "Invoice tidak ditemukan." }, 404); }
    }

    if (path === "/api/billing/payments/manual" && method === "POST") {
      const actor = await authenticateCounselor(request, env);
      if (!actor) return jsonResponse({ ok: false, message: "Autentikasi konselor diperlukan." }, 401);
      const parsed = await readJson(request, 4096);
      if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
      const body = parsed.body || {};
      const methodName = clean(body.method, 32);
      if (!["bank_transfer", "qris_manual", "cash"].includes(methodName)) return jsonResponse({ ok: false, message: "Metode pembayaran manual tidak valid." }, 400);
      try {
        const result = await ledgerJson(env, "/payments/manual", "POST", {
          invoiceId: clean(body.invoiceId, 60), method: methodName,
          reference: clean(body.reference, 100), actor: clean(actor.user || "konselor", 120)
        });
        return jsonResponse(result, 201);
      } catch (error) { return jsonResponse({ ok: false, message: error.message }, 400); }
    }

    const verifyMatch = path.match(/^\/api\/billing\/payments\/([A-Za-z0-9_-]{8,80})\/verify$/);
    if (verifyMatch && method === "POST") {
      const actor = await authenticateCounselor(request, env);
      if (!actor) return jsonResponse({ ok: false, message: "Autentikasi konselor diperlukan." }, 401);
      try {
        const result = await ledgerJson(env, "/payments/verify", "POST", { paymentId: verifyMatch[1], actor: clean(actor.user || "konselor", 120) });
        try { await env.ASESMEN_KV.put("audit:billing:payment:" + verifyMatch[1], JSON.stringify({ action: "verify_manual_payment", actor: clean(actor.user || "konselor", 120), at: new Date().toISOString() })); } catch (_) {}
        return jsonResponse(result);
      } catch (error) { return jsonResponse({ ok: false, message: error.message }, 400); }
    }

    if (path === "/api/billing/public/checkout" && method === "POST") {
      const parsed = await readJson(request, 2048);
      if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
      const token = clean((parsed.body || {}).token, 100);
      if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return jsonResponse({ ok: false, message: "Tautan invoice tidak valid." }, 400);
      if (!env.MIDTRANS_SERVER_KEY || !env.MIDTRANS_SIGNATURE_KEY) return jsonResponse({ ok: false, message: "Pembayaran online belum diaktifkan. Pengelola perlu mengonfigurasi Server Key dan Signature Secret Key Midtrans." }, 503);
      let invoice;
      try { invoice = (await ledgerJson(env, "/public?hash=" + encodeURIComponent(await sha256Hex(token)))).invoice; }
      catch (_) { return jsonResponse({ ok: false, message: "Invoice tidak ditemukan atau sudah tidak tersedia." }, 404); }
      if (invoice.status === "paid" || invoice.status === "cancelled") return jsonResponse({ ok: false, message: "Invoice sudah lunas atau dibatalkan." }, 409);
      const orderId = "RT-" + invoice.id.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 38) + "-" + randomToken().slice(0, 6);
      const paymentId = "PAY-" + randomToken().slice(0, 16);
      try {
        await ledgerJson(env, "/payments/online", "POST", { invoiceId: invoice.id, paymentId, orderId, amount: invoice.amount });
        const production = String(env.MIDTRANS_ENV || "sandbox").toLowerCase() === "production";
        const endpoint = production ? "https://app.midtrans.com/snap/v1/transactions" : "https://app.sandbox.midtrans.com/snap/v1/transactions";
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Accept": "application/json", "Content-Type": "application/json", "Authorization": "Basic " + btoa(env.MIDTRANS_SERVER_KEY + ":") },
          body: JSON.stringify({ transaction_details: { order_id: orderId, gross_amount: invoice.amount }, item_details: [{ id: invoice.id.slice(0, 50), price: invoice.amount, quantity: 1, name: invoice.description.slice(0, 50) }], customer_details: { first_name: invoice.clientName.slice(0, 50) } })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.redirect_url) {
          await ledgerJson(env, "/payments/failed", "POST", { paymentId, reason: "midtrans_request_failed" }).catch(() => {});
          return jsonResponse({ ok: false, message: "Midtrans belum dapat membuat halaman pembayaran. Periksa konfigurasi akun dan kredensial." }, 502);
        }
        await ledgerJson(env, "/payments/redirect", "POST", { paymentId, redirectUrl: result.redirect_url });
        return jsonResponse({ ok: true, redirectUrl: result.redirect_url });
      } catch (error) { return jsonResponse({ ok: false, message: error.message }, 502); }
    }

    if (path === "/api/billing/webhook/midtrans" && method === "POST") {
      const parsed = await readJson(request, 16384);
      if (parsed.error) return jsonResponse({ ok: false, message: parsed.error }, 400);
      const body = parsed.body || {};
      if (!env.MIDTRANS_SIGNATURE_KEY || !body.order_id || !body.status_code || !body.gross_amount || !body.signature_key) {
        return jsonResponse({ ok: false, message: "Notifikasi pembayaran tidak dapat diverifikasi." }, 401);
      }
      const expected = await sha512(String(body.order_id) + String(body.status_code) + String(body.gross_amount) + env.MIDTRANS_SIGNATURE_KEY);
      if (expected.toLowerCase() !== String(body.signature_key).toLowerCase()) return jsonResponse({ ok: false, message: "Signature notifikasi tidak valid." }, 401);
      const successful = String(body.status_code) === "200" &&
        (body.transaction_status === "settlement" || (body.transaction_status === "capture" && body.fraud_status === "accept"));
      try {
        await ledgerJson(env, "/payments/webhook", "POST", {
          orderId: clean(body.order_id, 80), successful,
          grossAmount: Number(String(body.gross_amount).split(".")[0]),
          transactionId: clean(body.transaction_id, 100),
          paymentType: clean(body.payment_type, 40),
          transactionStatus: clean(body.transaction_status, 40)
        });
        return jsonResponse({ ok: true });
      } catch (error) { return jsonResponse({ ok: false, message: error.message }, 400); }
    }

    return null;
  }

  return { handle };
}

export class BillingLedger {
  constructor(ctx) { this.ctx = ctx; }

  async fetch(request) {
    const url = new URL(request.url);
    const body = request.method === "POST" ? await request.json().catch(() => ({})) : {};
    try {
      const result = await this.ctx.storage.transaction(async txn => {
        if (url.pathname === "/invoices" && request.method === "GET") {
          const rows = await txn.list({ prefix: "invoice:", limit: 1000 });
          return { ok: true, invoices: Array.from(rows.values()).sort((a,b) => String(b.createdAt).localeCompare(String(a.createdAt))) };
        }
        if (url.pathname === "/invoices" && request.method === "POST") {
          const invoice = body.invoice;
          if (!invoice || typeof invoice.id !== "string" || !body.tokenHash) return { ok: false, status: 400, message: "Data invoice tidak valid." };
          if (await txn.get("invoice:" + invoice.id)) return { ok: false, status: 409, message: "Nomor invoice sudah digunakan." };
          await txn.put("invoice:" + invoice.id, invoice);
          await txn.put("token:" + body.tokenHash, { invoiceId: invoice.id, expiresAt: Date.now() + 365 * 86400000 });
          return { ok: true };
        }
        if (url.pathname === "/public" && request.method === "GET") {
          const hash = url.searchParams.get("hash") || "";
          const token = await txn.get("token:" + hash);
          if (!token || Date.now() > token.expiresAt) return { ok: false, status: 404, message: "Invoice tidak ditemukan atau tautan telah kedaluwarsa." };
          const invoice = await txn.get("invoice:" + token.invoiceId);
          if (!invoice) return { ok: false, status: 404, message: "Invoice tidak ditemukan." };
          return { ok: true, invoice: { id: invoice.id, clientName: invoice.clientName, description: invoice.description, amount: invoice.amount, currency: "IDR", dueDate: invoice.dueDate, status: invoice.status, createdAt: invoice.createdAt, payments: (invoice.payments || []).map(p => ({ method: p.method, status: p.status, createdAt: p.createdAt })) } };
        }
        if (url.pathname === "/payments/manual" && request.method === "POST") {
          const invoice = await txn.get("invoice:" + body.invoiceId);
          if (!invoice || invoice.status === "paid" || invoice.status === "cancelled") return { ok: false, status: 404, message: "Invoice tidak tersedia untuk pembayaran." };
          if ((invoice.payments || []).some(item => item.status === "pending_verification" || item.status === "pending")) return { ok: false, status: 409, message: "Masih ada pembayaran yang menunggu penyelesaian atau verifikasi." };
          const payment = { id: "PAY-" + randomToken().slice(0, 18), method: body.method, status: "pending_verification", reference: body.reference || "", createdAt: new Date().toISOString(), createdBy: body.actor };
          invoice.payments = invoice.payments || [];
          invoice.payments.push(payment);
          invoice.status = "pending_verification";
          await txn.put("invoice:" + invoice.id, invoice);
          return { ok: true, payment, invoiceId: invoice.id };
        }
        if (url.pathname === "/payments/verify" && request.method === "POST") {
          const rows = await txn.list({ prefix: "invoice:", limit: 1000 });
          for (const invoice of rows.values()) {
            const payment = (invoice.payments || []).find(item => item.id === body.paymentId);
            if (!payment) continue;
            if (payment.method === "online") return { ok: false, status: 409, message: "Pembayaran online diverifikasi melalui webhook, bukan tombol manual." };
            if (payment.status === "verified") return { ok: true, invoice, payment };
            if (invoice.status === "paid") return { ok: false, status: 409, message: "Invoice sudah lunas." };
            payment.status = "verified";
            payment.verifiedAt = new Date().toISOString();
            payment.verifiedBy = body.actor;
            invoice.status = "paid";
            invoice.paidAt = payment.verifiedAt;
            await txn.put("invoice:" + invoice.id, invoice);
            return { ok: true, invoice, payment };
          }
          return { ok: false, status: 404, message: "Pembayaran tidak ditemukan." };
        }
        if (url.pathname === "/payments/online" && request.method === "POST") {
          const invoice = await txn.get("invoice:" + body.invoiceId);
          if (!invoice || invoice.status === "paid" || invoice.status === "cancelled") return { ok: false, status: 404, message: "Invoice tidak tersedia." };
          if ((invoice.payments || []).some(item => item.status === "pending_verification" || item.status === "pending")) return { ok: false, status: 409, message: "Masih ada transaksi pembayaran yang belum selesai." };
          invoice.payments = invoice.payments || [];
          invoice.payments.push({ id: body.paymentId, orderId: body.orderId, method: "online", status: "pending", amount: body.amount, createdAt: new Date().toISOString() });
          invoice.status = "pending";
          await txn.put("invoice:" + invoice.id, invoice);
          await txn.put("order:" + body.orderId, { invoiceId: invoice.id, paymentId: body.paymentId });
          return { ok: true };
        }
        if (url.pathname === "/payments/redirect" && request.method === "POST") {
          const rows = await txn.list({ prefix: "invoice:", limit: 1000 });
          for (const invoice of rows.values()) {
            const payment = (invoice.payments || []).find(item => item.id === body.paymentId);
            if (payment) { payment.redirectUrl = body.redirectUrl; await txn.put("invoice:" + invoice.id, invoice); return { ok: true }; }
          }
          return { ok: false, status: 404, message: "Transaksi tidak ditemukan." };
        }
        if (url.pathname === "/payments/failed" && request.method === "POST") {
          const rows = await txn.list({ prefix: "invoice:", limit: 1000 });
          for (const invoice of rows.values()) {
            const payment = (invoice.payments || []).find(item => item.id === body.paymentId);
            if (payment) { payment.status = "failed"; payment.failedReason = body.reason; await txn.put("invoice:" + invoice.id, invoice); return { ok: true }; }
          }
          return { ok: false, status: 404, message: "Transaksi tidak ditemukan." };
        }
        if (url.pathname === "/payments/webhook" && request.method === "POST") {
          const order = await txn.get("order:" + body.orderId);
          if (!order) return { ok: false, status: 404, message: "Order pembayaran tidak ditemukan." };
          const invoice = await txn.get("invoice:" + order.invoiceId);
          if (!invoice) return { ok: false, status: 404, message: "Invoice tidak ditemukan." };
          const payment = (invoice.payments || []).find(item => item.id === order.paymentId);
          if (!payment) return { ok: false, status: 404, message: "Catatan pembayaran tidak ditemukan." };
          if (body.grossAmount !== payment.amount) return { ok: false, status: 400, message: "Nominal notifikasi tidak cocok dengan invoice." };
          if (payment.status === "verified") return { ok: true, duplicate: true };
          if (body.successful) {
            payment.status = "verified"; payment.transactionId = body.transactionId;
            payment.paymentType = body.paymentType; payment.verifiedAt = new Date().toISOString();
            invoice.status = "paid"; invoice.paidAt = payment.verifiedAt;
          } else if (body.transactionStatus === "expire" || body.transactionStatus === "cancel" || body.transactionStatus === "deny") {
            payment.status = "failed"; payment.failedAt = new Date().toISOString();
            if (invoice.status !== "paid") invoice.status = "pending";
          }
          await txn.put("invoice:" + invoice.id, invoice);
          return { ok: true };
        }
        return { ok: false, status: 404, message: "Operasi Billing tidak dikenal." };
      });
      return json(result, result.status || 200);
    } catch (_) { return json({ ok: false, message: "Penyimpanan Billing mengalami gangguan." }, 500); }
  }
}
