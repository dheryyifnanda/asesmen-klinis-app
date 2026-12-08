# Telekonseling — Implementasi Cloudflare RealtimeKit

Status: backend, halaman web, dan wrapper Android WebView tersedia serta sudah masuk jalur deployment GitHub Actions. Cloudflare Production memiliki RealtimeKit App, dua preset, Worker Secret `CLOUDFLARE_API_TOKEN`, dan cron trigger setiap lima menit. Wrapper Android kini meneruskan permintaan kamera/mikrofon dari WebView melalui izin runtime Android dengan origin allowlist. Keberhasilan build/deploy bukan bukti sesi audio/video end-to-end pada semua perangkat.

## Komponen Production

- Worker: `asesmen-klinis-app`
- RealtimeKit App: `asesmen-klinis-app-production`
- App ID: `9440da5a-5d86-4c28-a52d-58e2f1fc68e0`
- Preset konselor: `clinical_counselor_host`
- Preset klien: `clinical_client_guest`
- Secret Worker: `CLOUDFLARE_API_TOKEN` (hanya nama Secret diverifikasi; nilai rahasia tidak dibaca)
- Variabel Worker: `CLOUDFLARE_ACCOUNT_ID`, `REALTIMEKIT_APP_ID`, `REALTIMEKIT_HOST_PRESET`, `REALTIMEKIT_CLIENT_PRESET`
- Cron: `*/5 * * * *`

Nama App dan preset telah diperiksa melalui daftar RealtimeKit pada akun Cloudflare. Isi detail izin preset belum dibaca ulang melalui endpoint detail preset; konfigurasi audio/video dan batasan fitur adalah berdasarkan keberhasilan pembuatan preset sebelumnya.

## Alur Penggunaan

1. Konselor masuk ke dashboard dan memilih ID klien yang benar.
2. Konselor menekan tombol **Telekonseling** pada panel kontrol akses sesi.
3. Halaman admin `/telekonseling.html?admin=1&clientId=...` menyediakan jadwal mulai/selesai dan pembuatan undangan.
4. Worker membuat meeting dengan perekaman, livestream, persistensi chat, transkripsi, dan ringkasan otomatis dinonaktifkan. Worker menyimpan metadata undangan dan hash kode akses; kode 8 digit hanya dikembalikan pada respons pembuatan undangan.
5. Konselor mengirim tautan undangan dan kode melalui kanal terpisah.
6. Klien membuka `/telekonseling.html?invite=...`, melihat jadwal, memasukkan kode, dan menyetujui pernyataan persetujuan awal sebelum meminta token peserta.
7. Konselor menekan **Mulai sebagai konselor**. Keduanya bergabung ke meeting yang sama menggunakan token participant yang dibuat oleh Worker.
8. Konselor dapat mencabut undangan. Worker mengubah status meeting menjadi `INACTIVE`, mencabut OTP Durable Object, dan mencatat audit minimum.
9. Setelah jadwal selesai ditambah 15 menit, cron setiap lima menit menonaktifkan meeting dan mencabut OTP secara otomatis.

## Endpoint Worker yang tersedia

- `POST /api/telecounseling/invitations`: membuat meeting dan undangan; hanya konselor terautentikasi.
- `GET /api/telecounseling/invitations?clientId=...`: daftar undangan untuk klien; pagination menggunakan cursor KV.
- `GET /api/telecounseling/invitation?invite=...`: informasi jadwal umum tanpa ID klien atau data klinis.
- `POST /api/telecounseling/host-token`: membuat token participant konselor; hanya konselor terautentikasi dan dalam jendela jadwal.
- `POST /api/telecounseling/client-join`: memvalidasi kode 8 digit dan persetujuan awal, mengklaim kode secara atomik, lalu membuat token participant klien.
- `POST /api/telecounseling/revoke`: mengubah meeting menjadi `INACTIVE` dan mencabut kode akses.

Tidak ada endpoint terpisah `/api/telecounseling/end` saat ini. Pengakhiran manual dilakukan dengan mencabut undangan. Penutupan otomatis dilakukan oleh cron.

## Izin media pada Android WebView

Wrapper native Android mengimplementasikan `WebChromeClient.onPermissionRequest` untuk permintaan media dari halaman telekonseling. Sebelum memberi izin ke halaman, aplikasi meminta izin runtime Android `Manifest.permission.CAMERA` dan/atau `Manifest.permission.RECORD_AUDIO`. WebView hanya menerima resource `PermissionRequest.RESOURCE_VIDEO_CAPTURE` dan/atau `PermissionRequest.RESOURCE_AUDIO_CAPTURE` bila origin adalah HTTPS `asesmenklinis.my.id` atau `www.asesmenklinis.my.id`. Resource WebView lain dan origin lain ditolak. Izin tetap bergantung pada pilihan pengguna di dialog sistem Android.

## Pengamanan yang diterapkan

- Cloudflare API Token tetap berada di Worker Secret dan tidak dikirim ke browser.
- Undangan memakai UUID acak dan tidak memuat nama klien/diagnosis.
- Kode akses acak 8 digit; yang disimpan di Durable Object hanya hash SHA-256 yang diberi secret `TOKEN_SECRET` dan terikat pada ID undangan.
- Maksimal lima percobaan kode salah; klaim dan konsumsi kode menggunakan transaksi Durable Object.
- Token participant dibatasi dari 10 menit sebelum jadwal hingga 15 menit setelah waktu selesai.
- Meeting dibuat dengan `record_on_start: false`, `live_stream_on_start: false`, `persist_chat: false`, `transcribe_on_end: false`, dan `summarize_on_end: false`.
- Penghapusan klien terlebih dahulu mencoba menonaktifkan meeting aktif terkait dan mencabut OTP. Jika operasi RealtimeKit gagal, penghapusan data klinis dibatalkan agar meeting tidak tertinggal tanpa rekam terkait.
- Cron menonaktifkan meeting yang melewati jendela sesi. Token yang sekadar kedaluwarsa tidak cukup untuk memutus peserta yang sudah tersambung; status meeting `INACTIVE` digunakan untuk menutup sesi.

## Batasan dan Pengujian yang Masih Diperlukan

- Checkbox pada halaman klien adalah konfirmasi awal, bukan formulir informed consent telekonseling yang lengkap. Sebelum dipakai dengan klien nyata, organisasi/konselor tetap perlu menjelaskan penggunaan penyedia pihak ketiga, risiko privasi dan jaringan, lokasi klien, kerahasiaan, prosedur keadaan darurat/krisis, alternatif layanan, dan kebijakan perekaman serta mendokumentasikan persetujuan sesuai ketentuan profesi/hukum.
- Deployment GitHub Actions, validasi sintaks/regresi, serta build APK tidak membuktikan kamera, mikrofon, reconnect, izin perangkat, dan pengalaman dua peserta bekerja pada setiap browser/perangkat.
- Pengujian end-to-end di perangkat Android fisik dan desktop, termasuk panggilan uji dua peserta tanpa data klinis, masih perlu dilakukan. Izin runtime WebView sudah diimplementasikan dan APK berhasil dikompilasi, tetapi perilaku kamera/mikrofon, perangkat Bluetooth, reconnect, dan lifecycle/background belum diverifikasi pada perangkat nyata.
- Nilai Secret tidak dibaca. Izin token `Realtime Admin` harus tetap dipastikan melalui konfigurasi token di Cloudflare.
- Detail preset telah diverifikasi melalui daftar nama, tetapi pengujian hak audio/video/host perlu dilakukan pada sesi uji.
- Jangan gunakan untuk klien nyata sebelum pengujian perangkat, keamanan, privasi, dan prosedur layanan selesai.
