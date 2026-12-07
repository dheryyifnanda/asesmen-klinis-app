# Fondasi Multi-AI Privat — Asesmen Klinis

Tanggal audit: 7 Desember 2026  
Branch: feat/private-multi-ai-foundation  
Status: fondasi arsitektur dan kontrol; **belum ada inferensi klinis yang diaktifkan**.

## Keputusan arsitektur
- OpenAI: provider utama yang direncanakan, tetapi tetap diblokir sampai penggunaan klinis, kontrak pemrosesan, retensi, lokasi, keamanan, dan persetujuan klien diverifikasi.
- Hugging Face: model pendamping yang dijalankan sendiri (mis. vLLM atau Text Generation Inference/TGI), bukan Hugging Face Inference Providers/router.
- NVIDIA: model pembanding melalui NVIDIA NIM yang dijalankan sendiri pada GPU/infrastruktur organisasi.
- Cloudflare Workers AI: fallback terakhir, hanya setelah penilaian dan persetujuan khusus.
- Gemini: dikeluarkan dari jalur klinis.

## Temuan audit kode
1. worker.js memiliki endpoint /api/ai-clinical-assistant, status provider, pembacaan dan penyimpanan draf, serta guard cloudflareInferenceImplemented = false. Jalur pembuatan draf masih fail-closed.
2. Status Worker saat ini masih menyebut Cloudflare sebagai primary dan daftar provider tidak merepresentasikan target OpenAI/Hugging Face/NVIDIA.
3. wrangler.toml saat ini menyetel AI_CLINICAL_PRIMARY_PROVIDER = cloudflare-workers-ai, AI_CLINICAL_EXTERNAL_PROVIDERS_ENABLED = false, dan AI_CLINICAL_PROVIDER_APPROVAL_REQUIRED = true.
4. Binding Workers AI tersedia pada konfigurasi, tetapi belum ada pemanggilan env.AI.run().
5. Secret HUGGINGFACE_API_KEY dan NVIDIA_API_KEY sebelumnya terdaftar, tetapi nilai secret tidak dapat dibaca melalui audit dan tidak membuktikan adanya server model privat. Secret tersebut tidak boleh dipakai sebagai bukti endpoint privat.
6. app.js memiliki pemicu otomatis setelah sesi selesai, tetapi memeriksa status provider dan tidak menghasilkan draf ketika layanan tidak tersedia.
7. Field persetujuan AI yang ada masih mengandung label/struktur lama terkait Gemini dan Cloudflare. Ini belum merupakan persetujuan multi-provider yang memadai.
8. wrangler.toml mengaktifkan invocation logs dan persistent traces/logs. Sebelum data klinis diproses, observability perlu ditinjau agar payload, prompt, jawaban, dan output tidak masuk log/trace. Jangan menonaktifkan audit keamanan yang tidak memuat konten klinis.

## Makna infrastruktur privat
### Hugging Face
Untuk benar-benar self-hosted, gunakan model berlisensi sesuai dan inference server seperti vLLM atau Text Generation Inference (TGI) di cluster/VM GPU organisasi. Aplikasi harus memanggil endpoint internal organisasi. Jangan memakai Hugging Face Inference Providers/router untuk data klinis karena permintaan dapat dirutekan ke provider inferensi eksternal.
Hugging Face Inference Endpoints adalah layanan dedicated/managed, bukan otomatis self-hosted. PrivateLink dapat memperketat koneksi tetapi tetap memerlukan penilaian perjanjian dan lokasi pemrosesan.

### NVIDIA
Gunakan NVIDIA NIM pada Kubernetes/VM GPU yang dikelola organisasi. Simpan NGC credential hanya untuk menarik image/model saat provisioning. Jalur inference runtime harus berada pada jaringan privat. Jika diperlukan, gunakan deployment air-gapped setelah artefak model dipindahkan melalui proses yang disetujui.

### Konektivitas Worker
Cloudflare Worker tidak boleh mengakses alamat privat yang belum terhubung secara eksplisit. Sediakan koneksi privat yang diautentikasi (mis. Cloudflare Tunnel + Cloudflare Access service token atau jaringan privat yang disetujui), batasi egress ke host/port yang di-allowlist, gunakan TLS, dan jangan membuat endpoint inference terbuka ke internet.

## Kebijakan provider dan fallback
Default untuk semua provider adalah disabled/unapproved. Status configured atau keberadaan API key tidak sama dengan persetujuan. Provider hanya dapat dipakai jika semua kondisi berikut terpenuhi:
- pemrosesan klinis untuk use case spesifik diizinkan oleh syarat provider dan kontrak;
- DPA/ketentuan pemrosesan, retensi, lokasi/wilayah, subprosesor, dan penggunaan untuk pelatihan sudah ditinjau;
- endpoint privat/host terverifikasi, autentikasi dan TLS aktif, egress dibatasi;
- persetujuan klien yang eksplisit dan spesifik untuk provider tersebut masih berlaku untuk sesi itu;
- persetujuan organisasi dan peninjauan hukum/privasi/keamanan telah dicatat;
- model, versi, lisensi, batas konteks, dan evaluasi kualitas sudah disetujui.
Fallback tidak boleh berarti kirim ulang ke provider lain. Fallback hanya boleh ke provider yang secara independen telah lolos seluruh gate di atas. Bila tidak ada provider yang memenuhi syarat, hentikan AI dengan aman dan lanjutkan asesmen/skoring deterministik.

## Tahapan implementasi
### Tahap 1 — fondasi aman (branch ini)
- Dokumentasikan pemetaan provider, syarat self-hosting, dan gate.
- Pertahankan semua jalur inferensi dalam keadaan nonaktif.
- Jangan ubah secret, jangan mengirim data klinis, dan jangan mengaktifkan flag approval.

### Tahap 2 — registry dan persetujuan provider
- Ganti field Gemini yang lama dengan persetujuan provider terpisah: OpenAI, Hugging Face private, NVIDIA private, Cloudflare.
- Simpan versi notice, tujuan, kategori data, provider/model, waktu, sesi, status setuju/tolak/cabut, dan aktor verifikasi.
- Server memvalidasi persetujuan per sesi; persetujuan umum layanan tidak cukup.
- Tambahkan status provider berbasis konfigurasi yang fail-closed dan tanpa mengungkap secret.

### Tahap 3 — adapter privat dengan data sintetis
- Definisikan adapter OpenAI-compatible untuk endpoint internal Hugging Face dan NVIDIA NIM.
- Allowlist origin/host; larang URL yang dikirim pengguna; validasi TLS; timeout, batas payload, dan batas token.
- Kirim hanya fixture sintetis. Uji bahwa egress hanya menuju endpoint internal yang dikonfigurasi.
- Catat metadata audit (provider/model/versi/request ID/status/durasi) tanpa prompt, jawaban, token, atau output klinis.

### Tahap 4 — integrasi dan validasi klinis
- Terapkan scoring instrumen secara deterministik di server.
- AI hanya menyusun draf enam bagian; jangan menghitung ulang skor mentah atau mendiagnosis otomatis.
- Simpan provenance, versi input, versi model, dan revisi; draf selalu membutuhkan tinjauan konselor.
- Jalankan uji keamanan, uji bias, validasi klinis terkontrol, dan peninjauan hukum/privasi sebelum aktivasi produksi.

## Definition of Done untuk tahap 1
- Dokumen arsitektur berada pada branch terpisah.
- Tidak ada secret/API key ditambahkan atau diubah.
- Tidak ada permintaan inference yang dilakukan.
- Tidak ada perubahan produksi atau deployment.
- Provider tetap belum disetujui sampai seluruh bukti tahap berikutnya tersedia.