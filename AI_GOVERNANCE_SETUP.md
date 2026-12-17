# Tata Kelola AI — asesmen-klinis-app v1.44

## Lima adapter provider

Router klinis menyediakan adapter standar untuk **gemini**, **grok**, **qwen**, **openrouter**, dan **xai**. Adapter tersedia di kode bukan berarti provider diizinkan memproses data klien.

- Gemini: Worker Secret GEMINI_API_KEY; model melalui GEMINI_MODEL atau AI_CLINICAL_GEMINI_MODEL.
- Grok: Worker Secret GROK_API_KEY atau XAI_API_KEY; model melalui GROK_MODEL atau AI_CLINICAL_GROK_MODEL.
- Qwen: binding Cloudflare Workers AI AI; model melalui QWEN_MODEL atau AI_CLINICAL_CLOUDFLARE_MODEL.
- OpenRouter: Worker Secret OPENROUTER_API_KEY; model melalui OPENROUTER_MODEL.
- xAI: Worker Secret XAI_API_KEY; model melalui XAI_MODEL.

Simpan semua kredensial hanya sebagai Worker Secrets. Jangan memasukkan nilai secret ke Git, frontend, log, laporan, atau percakapan.

## Gerbang wajib untuk data klien

Setiap permintaan yang memuat data klinis wajib lolos seluruh pemeriksaan berikut sebelum adapter dipanggil:

1. Autentikasi dan verifikasi peran profesional.
2. Persetujuan klien yang masih berlaku dan secara eksplisit mencakup provider tujuan.
3. Sanitasi PII di backend sebelum payload diserahkan kepada adapter.
4. HMAC audit valid dengan kunci minimal 32 byte.
5. Checkpoint sesi valid dan cocok dengan data tersimpan.
6. Provider tercantum pada ACTIVE_AI_PROVIDERS dan lolos validasi teknis/model serta consent klien bertanda tangan yang secara eksplisit mencakup provider tujuan.
7. Untuk gambar/media sensitif, persetujuan scope media provider dan CLINICAL_AI_ALLOW_SENSITIVE_MEDIA=true.
8. Lingkungan preview tidak boleh menggunakan binding, secret, KV, Durable Object, R2, atau data produksi.

Gerbang runtime tidak lagi membaca allowlist DPA/clinical-scope lama. Runtime tetap memeriksa ACTIVE_AI_PROVIDERS, flag validasi teknis/model, consent klien spesifik provider, autentikasi klinisi, sanitasi PII, HMAC, dan checkpoint sesi. Pembatasan media sensitif tetap menggunakan CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS dan CLINICAL_AI_ALLOW_SENSITIVE_MEDIA=true. Tidak ada fallback lintas provider tanpa consent.

DPA dan clinical-scope allowlist lama dipertahankan hanya sebagai metadata kompatibilitas konfigurasi, bukan sebagai gerbang runtime. Kewajiban hukum/kontraktual dan peninjauan privasi provider tetap perlu diselesaikan secara organisasi; penghapusan gerbang lama tidak menghapus consent klien atau kontrol keamanan backend.

## Perilaku fitur

- Semua sesi kuesioner: skoring deterministik dari backend; AI boleh membuat kategori/interpretasi awal hanya jika norma atau cut-off yang tepat tersedia, analisis awal, dan rekomendasi arah intervensi sebagai draf untuk tinjauan profesional.
- Jurnaling 30 hari: ringkasan pola laporan diri hanya setelah persetujuan privasi jurnal dan persetujuan khusus pemrosesan AI/provider diverifikasi. Penarikan persetujuan menghentikan pemrosesan, tanpa menghapus jurnal asli.
- Semua keluaran AI terkait klien berstatus DRAFT_AI_PENDING_REVIEW. Psikolog/psikiater wajib memeriksa, menyempurnakan, dan menetapkan kesimpulan/diagnosis akhir.
- Lembar Kerja Ringkasan dan Rekam Klien selalu ditolak dengan AI_AREA_BLOCKED. Sinkronisasi ke Hasil Asesmen merupakan pekerjaan sistem, bukan generasi AI.
- AI Copilot hanya untuk informasi umum/edukasi psikologi, psikiatri, kesehatan mental, kondisi fisik terkait kesehatan mental, psikofarmakologi, dan terapi. Jangan memasukkan identitas, jawaban, jurnal, foto, catatan konseling, atau data klinis mentah ke Copilot umum.

## Variabel dan secret

- AI_ENABLED=true dan CLINICAL_GATE_ENABLED=true mengaktifkan jalur fitur, bukan mengesampingkan gate.
- ACTIVE_AI_PROVIDERS adalah allowlist operasional. Nama yang didukung: gemini,grok,qwen,openrouter,xai.
- DPA_APPROVED_PROVIDERS adalah variabel legacy untuk kompatibilitas; tidak dibaca oleh gerbang runtime klinis.
- CLINICAL_AI_CLINICAL_SCOPE_APPROVED_PROVIDERS adalah variabel legacy untuk kompatibilitas; tidak dibaca oleh gerbang runtime klinis.
- CLINICAL_AI_MEDIA_SCOPE_APPROVED_PROVIDERS adalah allowlist ruang lingkup media sensitif.
- CLINICAL_AUDIT_HMAC_KEY_V1 atau nama secret yang dibaca helper HMAC harus berisi minimal 32 byte UTF-8.
- Versi dipertahankan: APP_VERSION=1.44, ANDROID_VERSION_CODE=25.

## Verifikasi sebelum deployment

Jalankan dari root repository:

~~~sh
node --check strict-clinical-ai-gate.js
node --check ai-area-lock.js
node --check ai-privacy-guard.js
node --check multi-provider-tri-ai.js
node --check worker.js
node --test tests/*.test.js tests/*.test.mjs
~~~

Jangan deploy jika pemeriksaan sintaks, unit test, workflow, isolasi preview, atau validasi governance gagal. Deployment produksi hanya dilakukan dari main setelah seluruh pemeriksaan berhasil.
