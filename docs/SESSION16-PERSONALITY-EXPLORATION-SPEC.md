# Sesi 16 — Eksplorasi Preferensi dan Kepribadian
Status: spesifikasi pengembangan; belum menjadi instrumen tervalidasi dan belum diaktifkan pada aplikasi.

## 1. Batas perubahan
- Sesi 1–15, menu, bank instrumen, data klien, tautan, endpoint, penyimpanan, jurnal, dan alur submit yang sudah ada tidak boleh diubah oleh pekerjaan Sesi 16.
- Pekerjaan ini ditambahkan secara terisolasi. Integrasi aplikasi baru dilakukan setelah bank butir, skoring, dokumentasi, dan tes lulus.
- Skoring harus deterministik. AI tidak menghitung skor dan tidak menetapkan tipe, diagnosis, atau keputusan klinis.
- Hasil bersifat eksploratif; konselor meninjau dan menyunting interpretasi. Tidak ada cut-off klinis atau norma populasi sebelum bukti empiris tersedia.

## 2. Empat komponen yang direncanakan

### 16.1 Preferensi kepribadian — instrumen orisinal
Tujuan: mengeksplorasi preferensi perilaku dalam empat domain konseptual yang luas: orientasi interaksi/energi, pendekatan terhadap informasi, pertimbangan keputusan, dan pengorganisasian aktivitas.
- Target awal: 32 butir (8 per domain), Likert 1–5.
- Ini bukan MBTI, bukan MBTI Form, bukan adaptasi atau terjemahan MBTI, dan tidak boleh memakai nama 16 tipe atau menyatakan ekuivalensi dengan MBTI.
- Pelaporan: skor domain kontinu dan uraian kecenderungan; hindari dikotomi mutlak.

### 16.2 Big Five / IPIP
Tujuan: mengukur lima domain kepribadian Big Five menggunakan butir IPIP yang berada dalam domain publik.
- Kandidat awal: IPIP 50-item set, 10 butir per domain.
- Sebelum integrasi: verifikasi sumber dan versi item yang tepat, pemetaan domain/facet, arah kunci setiap item, dan izin penggunaan terjemahan yang dibuat.
- Terjemahan Indonesia harus melalui penerjemahan, rekonsiliasi, telaah ahli, wawancara kognitif, dan uji coba. Jangan menyebutnya adaptasi tervalidasi sebelum pengujian.
- Skor domain dilaporkan terpisah. Jangan membuat skor total Big Five.

### 16.3 Eksplorasi enam faktor kepribadian — alternatif orisinal
- Instrumen HEXACO-PI-R resmi tidak disalin, diterjemahkan, atau diimplementasikan tanpa izin yang sesuai.
- Jika dilanjutkan tanpa lisensi, nama produk harus deskriptif dan tidak memakai merek/nama HEXACO atau mengklaim sebagai HEXACO.
- Blueprint enam domain baru hanya boleh dibuat setelah kajian konstruk dan telaah ahli; tidak boleh mengklaim kesetaraan dengan HEXACO.

### 16.4 Eksplorasi kekuatan karakter — alternatif orisinal
- VIA Survey, butir VIA, struktur klasifikasi VIA, dan materi resminya tidak direproduksi tanpa izin.
- Jika dilanjutkan tanpa lisensi, buat taksonomi dan butir orisinal yang independen; jangan memakai nama VIA/VIA Survey atau mengklaim hasil sebagai 24 VIA Character Strengths.
- Blueprint domain dan indikator harus disusun dari literatur terbuka yang ditelaah, lalu dinilai ahli.

## 3. Format respons dan aturan skoring
Skala kandidat untuk instrumen orisinal dan IPIP: 1 = Sangat Tidak Sesuai; 2 = Tidak Sesuai; 3 = Netral/Ragu-ragu; 4 = Sesuai; 5 = Sangat Sesuai. Instruksi waktu acuan harus ditentukan per instrumen dan konsisten.
- Setiap butir mempunyai ID stabil, domain, arah kunci, sumber/redaksi, versi, dan status telaah.
- Reverse scoring untuk skala 1–5: skor balik = 6 − respons.
- Jangan menghitung skor bila ada respons hilang atau tidak valid, kecuali manual instrumen yang sah menentukan aturan prorata.
- Simpan respons mentah, skor hasil pembalikan, dan skor domain secara terpisah.
- Jangan membuat kategori rendah/sedang/tinggi, persentil, norma, atau rekomendasi klinis tanpa dasar validasi yang relevan.
- Setiap skor harus dapat direproduksi dari respons dan versi kunci yang tercatat.

## 4. Standar dokumentasi
Setiap instrumen wajib memiliki: definisi konstruk; blueprint domain-indikator; tabel spesifikasi butir; sumber dan status hak penggunaan; petunjuk administrasi; skala respons; kunci dan rumus skoring; aturan data hilang; interpretasi deskriptif; batasan penggunaan; riwayat versi; catatan telaah ahli; protokol uji coba; dan laporan psikometrik.

## 5. Tahapan validasi
1. Audit sumber, lisensi, dan kesesuaian konstruk.
2. Susun blueprint dan bank butir.
3. Telaah ahli (psikometri, psikologi kepribadian, bahasa Indonesia, dan konteks penggunaan).
4. Wawancara kognitif dan uji keterbacaan.
5. Uji coba lapangan dengan persetujuan etik dan informed consent yang sesuai.
6. Analisis distribusi respons, data hilang, daya beda, reliabilitas, struktur faktor, dan bukti validitas.
7. Revisi dan dokumentasikan versi; norma hanya jika desain sampel dan bukti representativitas memadai.
8. Integrasi ke aplikasi setelah gate validasi konten dan pengujian teknis dipenuhi.

## 6. Gate integrasi aplikasi
- Tambahkan katalog Sesi 16 secara terpisah; jangan menyisipkan item ke katalog sesi lama.
- Setiap instrumen mempunyai ID, versi, urutan, skala, dan scorer terpisah.
- Gunakan pola penyimpanan dan submit yang sudah ada setelah implementasinya diaudit; jangan mengubah kontrak endpoint atau format sesi lama.
- Autosave harus mempertahankan client ID dan session/instrument ID; submit final harus diverifikasi server.
- Cegah duplikasi submit dengan idempotency key dan uji retry/offline sesuai pola aplikasi yang ada.
- Laporan per instrumen dan laporan integratif menyimpan sumber skor, versi instrumen, waktu, dan status tinjauan konselor.
- Finalisasi laporan tetap menjadi kewenangan konselor.

## 7. Rencana tes sebelum integrasi
- Jumlah item, ID unik, opsi skala, dan kunci sesuai blueprint.
- Batas minimum/maksimum skoring serta reverse-scoring.
- Respons kosong, nilai di luar rentang, pecahan, jawaban ekstra, dan urutan item diubah harus ditolak atau ditangani sesuai spesifikasi.
- Skor setiap domain diuji secara terpisah; tidak ada skor total gabungan lintas instrumen.
- Respons yang sama dengan versi instrumen yang sama menghasilkan skor yang sama.
- Regresi: seluruh tes instrumen dan alur sesi 1–15 tetap lulus tanpa perubahan.
- Integrasi: autosave, pemulihan, submit, sinkronisasi, dan tampilan laporan diuji dengan data sintetis; jangan memakai data klien nyata untuk pengujian.

## 8. Status saat dokumen dibuat
- Spesifikasi awal tersimpan pada branch fitur.
- Belum ada perubahan kode runtime, database/KV, worker, atau deployment.
- Belum ada butir yang dinyatakan tervalidasi.
- Instrumen resmi yang memerlukan izin tidak akan direproduksi; jalur alternatif harus independen dan diberi nama berbeda.
