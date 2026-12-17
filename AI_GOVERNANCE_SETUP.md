# Tata kelola AI — asesmen-klinis-app v1.44

## Provider adapter

Router menyediakan adapter terstandar untuk lima provider:
- Gemini: `GEMINI_API_KEY`, model `GEMINI_MODEL` atau `AI_CLINICAL_GEMINI_MODEL`.
- Grok: `GROK_API_KEY` atau `XAI_API_KEY`, endpoint xAI.
- Qwen: binding Cloudflare Workers AI `AI`, model `QWEN_MODEL` atau `AI_CLINICAL_CLOUDFLARE_MODEL`.
- OpenRouter: `OPENROUTER_API_KEY`, model `OPENROUTER_MODEL`.
- xAI: `XAI_API_KEY`, model `XAI_MODEL`.

Kunci rahasia hanya disimpan sebagai Worker Secrets, tidak pernah dimasukkan ke Git. Adapter menggunakan timeout, status HTTP/error terstruktur, dan menandai keluaran sebagai draf yang memerlukan tinjauan profesional.

## Jalur data klien

- Jalur klinis produksi saat ini menggunakan Qwen melalui binding Cloudflare Workers AI, setelah autentikasi konselor, persetujuan klien, sanitasi PII backend, HMAC audit, dan checkpoint sesi lolos.
- Penghapusan allowlist DPA lama tidak menghapus persetujuan pemrosesan data. Jangan mengirim data klien ke Gemini, Grok/xAI, atau OpenRouter sebelum persetujuan klien secara eksplisit mencakup provider tersebut dan implementasi verifikasi consent provider-spesifik tersedia.
- Jangan melakukan fallback lintas vendor untuk data klien tanpa consent yang mencakup vendor tujuan.
- Jurnal 30 hari tetap membutuhkan persetujuan khusus ringkasan jurnal serta consent pemrosesan AI yang masih berlaku. Penarikan consent menghentikan pemrosesan.
- Semua hasil skoring, kategori, interpretasi, analisis, ringkasan jurnal, dan rekomendasi merupakan **DRAF SEMENTARA**. Psikolog/psikiater melakukan verifikasi, penyempurnaan, dan penetapan diagnosis.
- AI tidak boleh menulis atau mengubah Lembar Kerja Ringkasan maupun Rekam Klien. Kedua area tetap diblokir melalui `AI_AREA_BLOCKED`.

## Kontrol wajib

- `AI_ENABLED=true` dan `CLINICAL_GATE_ENABLED=true`.
- HMAC audit menggunakan `CLINICAL_AUDIT_HMAC_KEY_V1` (minimal 32 byte) dan key ID yang sesuai.
- Consent diverifikasi di backend; payload disanitasi sebelum adapter menerima data.
- Checkpoint membuktikan sesi kuesioner selesai atau persetujuan sesi afirmatif masih aktif.
- Preview menggunakan KV, Durable Object, dan R2 terpisah; `PREVIEW_AI_ISOLATED_ENABLED=false`; tidak memakai data atau secret produksi.
- Versi rilis tetap `APP_VERSION=1.44` dan `ANDROID_VERSION_CODE=25`.

## Verifikasi

Jalankan dari root repository:

```sh
node --check strict-clinical-ai-gate.js
node --check multi-provider-tri-ai.js
node --check worker.js
node --test tests/*.test.js tests/*.test.mjs > /tmp/test-output.log 2>&1
tail -n 30 /tmp/test-output.log
```

Jangan deploy bila pemeriksaan sintaks, seluruh unit test, validasi workflow, atau pemeriksaan isolasi preview gagal. Deploy hanya dari `main` setelah branch perubahan di-merge dan seluruh pemeriksaan wajib sukses.
