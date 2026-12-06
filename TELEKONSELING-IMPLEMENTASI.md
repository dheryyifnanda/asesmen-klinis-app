# Rancangan Integrasi Telekonseling — Cloudflare RealtimeKit

Status: RealtimeKit App dan preset Production sudah dibuat; Secret API Token sudah terdaftar pada Worker. Endpoint backend telekonseling dan halaman undangan/panggilan sudah ditambahkan ke repository. Belum dinyatakan siap produksi sampai deployment dan pengujian end-to-end berhasil.

## Keputusan produk

- Infrastruktur media: Cloudflare RealtimeKit (audio/video di dalam aplikasi).
- Konselor: tetap login dengan autentikasi konselor yang sudah ada.
- Klien: tidak membuat akun permanen. Klien membuka tautan undangan khusus dan memasukkan kode sekali pakai.
- Tidak menggunakan Google Meet.
- Perekaman, transkripsi, ringkasan otomatis, dan penyimpanan chat dinonaktifkan secara default.

## Alur pengguna

1. Konselor login, memilih klien dari daftar, lalu membuat undangan telekonseling dan menetapkan jendela jadwal.
2. Worker membuat meeting RealtimeKit dan menyimpan metadata serta hash kode undangan. Token konselor dibuat saat konselor menekan tombol Mulai sebagai konselor.
3. Aplikasi menampilkan tautan undangan dan kode akses. Demi keamanan, kode sebaiknya dikirim melalui kanal terpisah dari tautan.
4. Klien membuka tautan, memasukkan kode, membaca dan menyetujui informed consent telekonseling, lalu meminta akses masuk.
5. Worker memeriksa masa berlaku, jadwal, status undangan, batas percobaan, dan penggunaan kode. Konsumsi kode harus atomik melalui Durable Object.
6. Hanya setelah verifikasi sukses, Worker membuat participant klien dan mengembalikan token peserta RealtimeKit ke browser klien. Kode di-claim dan dikonsumsi atomik melalui Durable Object; percobaan salah dibatasi lima kali.
7. Konselor membuka halaman admin telekonseling untuk klien terpilih, membuat undangan, lalu menekan Mulai sebagai konselor. Keduanya bergabung ke meeting ID yang sama melalui RealtimeKit SDK.
8. Konselor dapat mencabut undangan. Pencabutan mengubah status meeting RealtimeKit menjadi INACTIVE dan menghapus data kode akses dari Durable Object.

## Endpoint Worker yang tersedia

Semua endpoint konselor mewajibkan `authenticateCounselor()`.

- `POST /api/telecounseling/invitations`: membuat undangan; input clientId, jadwal mulai/akhir, dan persetujuan/tujuan sesi yang diperlukan. Output invitationId, URL undangan, kode sekali pakai, dan masa berlaku.
- `GET /api/telecounseling/invitations?clientId=...`: daftar metadata undangan milik klien terpilih; tidak pernah mengembalikan kode atau token.
- `POST /api/telecounseling/host-token`: menerbitkan/mengambil token participant konselor setelah memeriksa undangan dan jadwal.
- `POST /api/telecounseling/client-join`: input invitationId dan kode. Memvalidasi dan mengonsumsi kode satu kali secara atomik, membuat participant klien, lalu mengembalikan authToken yang terikat pada meeting/participant.
- `POST /api/telecounseling/revoke`: mencabut undangan dan menghapus participant/token terkait bila tersedia.
- `POST /api/telecounseling/end`: menandai sesi selesai dan menonaktifkan akses masuk baru.

Rute publik untuk membuka undangan hanya mengembalikan tampilan form kode dan status umum; tidak boleh mengungkap clientId, nama klien, diagnosis, atau data asesmen.

## Penyimpanan dan keamanan

- Cloudflare API token dan RealtimeKit App ID disimpan sebagai Worker secrets/variables; API token tidak pernah masuk ke HTML, JavaScript browser, URL, atau log.
- Gunakan secret Worker: `CLOUDFLARE_API_TOKEN`; variable: `REALTIMEKIT_APP_ID`, `REALTIMEKIT_HOST_PRESET`, dan `REALTIMEKIT_CLIENT_PRESET`. Account ID dapat berupa variable `CLOUDFLARE_ACCOUNT_ID`.
- Token kode undangan: angka acak kriptografis 8 digit; simpan hash yang diberi secret server-side saja. Berlaku hingga jendela sesi berakhir, maksimum 5 percobaan, sekali pakai, serta terikat ke undangan dan klien yang dipilih konselor.
- Invitation ID dan client participant ID dibuat acak dan tidak memuat nama, nomor telepon, atau diagnosis.
- Gunakan Durable Object untuk konsumsi kode atomik dan mencegah dua permintaan paralel menggunakan kode yang sama. KV hanya menyimpan metadata non-otoritatif dengan TTL; KV bukan sumber kebenaran untuk keputusan sekali pakai.
- Batasi waktu join 10 menit sebelum jadwal hingga 15 menit setelah waktu selesai. Backend wajib memeriksa waktu, bukan hanya UI.
- Jangan menaruh nama lengkap/ID klinis pada judul meeting atau nama peserta RealtimeKit. Gunakan label netral.
- Meeting dibuat dengan `record_on_start: false`, `transcribe_on_end: false`, `summarize_on_end: false`, `persist_chat: false`, dan `live_stream_on_start: false`.
- Jangan menyimpan media audio/video di KV. Audit hanya metadata minimum: ID undangan internal, aktor, waktu, status, dan hasil tindakan; hindari isi percakapan.
- Hapus atau cabut participant ketika sesi dibatalkan, klien salah masuk, atau akses perlu dihentikan.
- Terapkan informed consent khusus telekonseling yang mencakup penggunaan penyedia infrastruktur pihak ketiga, risiko jaringan/perangkat, privasi lokasi klien, prosedur keadaan darurat, dan kebijakan perekaman (default tidak direkam).

## UI yang ditambahkan

Dashboard konselor:
- Halaman admin telekonseling di `telekonseling.html?admin=1&clientId=...`; memakai token konselor dari sessionStorage yang sudah digunakan aplikasi.
- Tombol Buat Undangan, Salin Tautan, Tampilkan/Salin Kode, Mulai Panggilan, Akhiri Panggilan, dan Cabut Undangan.
- Status: draf, menunggu klien, terverifikasi, berlangsung, selesai, kedaluwarsa, dicabut.
- Kode tidak ditampilkan lagi setelah alur distribusi selesai kecuali konselor menerbitkan kode baru.

Portal klien:
- Halaman undangan khusus `telekonseling.html?invite=...` yang tidak menampilkan dashboard atau data klinis.
- Input kode akses, penjelasan consent, persiapan kamera/mikrofon, dan tombol Gabung Konseling.
- Komponen RealtimeKit UI tampil di dalam halaman aplikasi. Token peserta hanya berada di memori halaman selama sesi, tidak disimpan ke localStorage/sessionStorage.
- Halaman berakhir setelah klien keluar; refresh memerlukan proses join yang aman sesuai kebijakan token.

## Integrasi RealtimeKit

Dokumentasi Cloudflare saat ini menggunakan REST API:
- Buat meeting: `POST /accounts/{account_id}/realtime/kit/{app_id}/meetings`
- Tambah participant: `POST /accounts/{account_id}/realtime/kit/{app_id}/meetings/{meeting_id}/participants`
- Preset menentukan peran dan hak media. App yang dibuat melalui dashboard menyediakan preset bawaan; nama preset aktual harus diverifikasi sebelum mengaktifkan fitur.
- Browser menginisialisasi RealtimeKit Client SDK menggunakan authToken participant yang dibuat oleh Worker.

Preset yang direncanakan: host konselor dengan host controls seperlunya, dan participant klien dengan hak audio/video dasar tanpa host controls. Jangan mengasumsikan nama preset sebelum app dibuat dan preset aktual diperiksa.

## Infrastruktur Production yang sudah dibuat

- RealtimeKit App: `asesmen-klinis-app-production`
- App ID: `9440da5a-5d86-4c28-a52d-58e2f1fc68e0`
- Preset konselor: `clinical_counselor_host`
- Preset klien: `clinical_client_guest`
- Preset khusus dibuat dengan audio/video aktif, tanpa perekaman, transkripsi, chat, polling, plugin, dan screen sharing. Konselor dapat mengelola peserta; klien tidak memiliki hak host.
- `wrangler.toml` sudah memuat `CLOUDFLARE_ACCOUNT_ID`, `REALTIMEKIT_APP_ID`, `REALTIMEKIT_HOST_PRESET`, dan `REALTIMEKIT_CLIENT_PRESET`.

## Konfigurasi yang masih diperlukan

1. Buat Cloudflare API Token dengan izin `Realtime Admin` pada akun yang benar, lalu simpan langsung sebagai Worker Secret `CLOUDFLARE_API_TOKEN`. Jangan kirim token melalui chat.
2. Pastikan Worker Production menerima variable yang sudah dicatat di `wrangler.toml`.
3. Verifikasi biaya RealtimeKit sesuai jumlah peserta dan durasi panggilan sebelum penggunaan rutin.

## Kriteria uji sebelum produksi

- Klien tanpa kode tidak dapat memperoleh token participant.
- Kode salah dibatasi; kode kedaluwarsa, dicabut, atau sudah digunakan ditolak.
- Dua permintaan paralel dengan kode sama hanya menghasilkan satu klaim sukses.
- Link/ID undangan tidak mengungkap identitas atau data klinis.
- Token API Cloudflare tidak pernah terlihat pada browser/network response.
- Konselor hanya dapat membuka undangan untuk klien yang dipilih dan terotorisasi.
- Token peserta tidak dapat dipakai untuk meeting lain; jadwal dan status meeting divalidasi server.
- Perekaman/transkripsi tidak aktif secara default.
- Kamera/mikrofon diuji di Android Chrome dan browser desktop; tangani izin ditolak, jaringan terputus, dan keluar dari sesi.
- Uji revoke, pembatalan, expiry, serta penghapusan klien.
- Lakukan peninjauan keamanan dan privasi sebelum data klien nyata diproses.

## Batasan status saat ini

Rancangan ini belum mengaktifkan telekonseling. Pada saat pemeriksaan, daftar RealtimeKit Apps pada akun Cloudflare yang terhubung masih kosong. Karena itu belum ada App ID atau nama preset production yang dapat dipakai. Implementasi endpoint dan UI produksi harus dilanjutkan setelah App dibuat dan secret API disimpan di Worker.