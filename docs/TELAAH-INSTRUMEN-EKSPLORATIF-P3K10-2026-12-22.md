# Dokumen Telaah Instrumen Eksploratif — Sesi 1–25

**Status dokumen:** Draf untuk telaah manusia; bukan persetujuan aktivasi.  
**Batas penggunaan:** Seluruh instrumen dalam dokumen ini tetap `enabled: false` dan `respondentVisible: false`. Tidak boleh digunakan oleh klien atau diaktifkan di produksi berdasarkan dokumen ini.  
**Sumber butir:** `exploratory-alternative-instruments.js` pada branch `staging/p3k10-review-and-synthetic-tests`.

## Petunjuk penelaah

Untuk setiap instrumen, isi nama penelaah dan tanggal telaah. Beri keputusan **Setuju** atau **Revisi** pada kolom keputusan instrumen. Catat revisi spesifik pada kolom catatan. Keputusan instrumen tidak menggantikan telaah lisensi, validasi psikometrik, penilaian etik, persetujuan klinis, protokol keselamatan, atau persetujuan rilis terpisah.

---

## 1. P3K-10 — Paket Pengalaman Perundungan dan Keamanan

- **Sesi:** Sesi 2
- **Status:** Eksploratif, belum tervalidasi; NONAKTIF
- **Administrasi:** Self-report terstruktur
- **Skoring:** Tidak ada skor numerik
- **Instruksi responden (untuk telaah; belum ditampilkan ke klien):** Jawab berdasarkan 12 bulan terakhir. Anda boleh melewati pertanyaan atau menghentikan pengisian. Jawaban digunakan untuk membantu percakapan dan pemeriksaan keselamatan oleh konselor, bukan untuk memberi label atau diagnosis.
- **Nama penelaah:** __________________________________
- **Tanggal telaah (YYYY-MM-DD):** ______________________
- **Keputusan instrumen:** [ ] Setuju  [ ] Revisi
- **Catatan/revisi yang diminta:** __________________________________________________

| ID | Butir | Jenis jawaban dan seluruh pilihan | Aturan penanda |
|---|---|---|---|
| P3K_01 | Apakah seseorang berulang kali melakukan tindakan yang membuat Anda merasa direndahkan atau tidak aman? | Tunggal: Ya; Tidak | Tidak ada penanda khusus. |
| P3K_02 | Apakah seseorang berulang kali mengucilkan, menyebarkan rumor, atau mengajak orang lain menjauhi Anda? | Tunggal: Ya; Tidak | Tidak ada penanda khusus. |
| P3K_03 | Apakah seseorang mengancam, mendorong, memukul, merusak barang, atau melakukan tindakan fisik terhadap Anda? | Tunggal: Ya; Tidak | Ya → tinjauan keselamatan konselor. |
| P3K_04 | Apakah orang yang melakukan tindakan tersebut memiliki kuasa, dukungan kelompok, atau posisi yang membuat Anda sulit membela diri? | Tunggal: Ya; Tidak | Tidak ada penanda khusus. |
| P3K_05 | Seberapa sering tindakan tersebut terjadi dalam periode yang Anda ingat? | Frekuensi: Tidak pernah; Satu kali; 2–3 kali; Sekitar sebulan sekali; Sekitar setiap minggu atau lebih sering | Tidak ada penanda khusus. |
| P3K_06 | Apakah Anda menerima pesan, unggahan, penyebaran gambar, atau ancaman digital yang tidak Anda inginkan? | Tunggal: Ya; Tidak | Ya → tinjauan keselamatan konselor. |
| P3K_07 | Di mana kejadian berlangsung? Pilih semua yang sesuai. | Multi-pilihan lokasi: Sekolah/kampus; Tempat kerja; Rumah/keluarga; Komunitas/pertemanan; Ruang publik; Internet/media sosial; Tempat lain; Tidak yakin | Tidak ada penanda khusus. |
| P3K_08 | Dampak apa yang Anda rasakan? Pilih semua yang sesuai. | Multi-pilihan: Saat ini saya merasa tidak aman atau terancam; Tidur terganggu; Konsentrasi terganggu; Menghindari tempat/kegiatan/orang tertentu; Hubungan atau kegiatan sosial terganggu; Tidak ada dampak yang ingin saya laporkan | Pilihan “Saat ini saya merasa tidak aman atau terancam” → tinjauan keselamatan konselor. “Tidak ada dampak” tidak boleh dipilih bersama pilihan lain. |
| P3K_09 | Apakah tindakan tersebut masih berlangsung atau Anda memperkirakan dapat terjadi lagi? | Tunggal: Ya; Tidak | Ya → tinjauan keselamatan prioritas. |
| P3K_10 | Apakah ada orang atau tempat yang saat ini dapat membantu menjaga keselamatan Anda? | Tunggal: Ya; Tidak; Belum yakin | Tidak atau Belum yakin → tanda kesenjangan dukungan dan tinjauan konselor. |

**Aturan penanda gabungan:** Tidak ada skor. Jawaban Ya pada P3K_03/P3K_06, pilihan “Saat ini saya merasa tidak aman atau terancam” pada P3K_08, atau Ya pada P3K_09 meminta tinjauan keselamatan konselor. P3K_09 memiliki prioritas tindak lanjut. Jawaban Tidak/Belum yakin pada P3K_10 meminta tinjauan kesenjangan dukungan. Penanda bukan diagnosis, bukan klasifikasi risiko otomatis, dan bukan layanan darurat.

**Arahan bantuan untuk tampilan simulasi klien (staging saja):** “Terima kasih sudah memberi tahu. Anda tidak harus menghadapi situasi ini sendirian. Jika Anda merasa tidak aman sekarang, pindahlah ke tempat yang lebih aman bila memungkinkan dan hubungi orang tepercaya yang dapat menemani Anda. Jika ada ancaman langsung atau cedera, hubungi layanan darurat setempat atau datangi IGD/layanan kesehatan terdekat. Anda dapat menghentikan pengisian dan meminta bantuan konselor. Jangan menunggu notifikasi aplikasi bila keselamatan Anda terancam.” Arahan ini bukan pengganti penilaian langsung, protokol perlindungan, atau rujukan darurat.

**Notifikasi konselor yang diharapkan pada simulasi:** Buat satu notifikasi internal untuk akun konselor uji, dengan judul “Perlu peninjauan keselamatan”, tingkat urgent bila P3K_09 = Ya dan normal untuk penanda lainnya. Isi hanya menyebutkan bahwa respons P3K-10 memerlukan tindak lanjut langsung dan meminta konselor membuka dashboard aman; jangan memasukkan isi jawaban sensitif ke push notification. Hindari notifikasi ganda untuk submission yang sama. Uji juga kondisi akun/rekam klien sintetis tidak ditemukan, pengiriman notifikasi gagal, dan retry idempoten.

## 2. PRP-12 — Paket Relasi Pengasuhan

- **Sesi:** Sesi 2
- **Status:** Eksploratif, belum tervalidasi; NONAKTIF
- **Administrasi:** Self-report frekuensi
- **Skoring:** Tidak ada skor total; ringkasan kelompok terpisah
- **Instruksi:** Pilih satu pengasuh dan satu periode (saat ini atau ingatan masa tumbuh-kembang). Jangan mencampur periode. Gunakan skala frekuensi 0–4; pertanyaan boleh dilewati.
- **Skala untuk setiap butir:** 0 Tidak pernah; 1 Jarang; 2 Kadang-kadang; 3 Sering; 4 Hampir selalu.
- **Nama penelaah:** __________________________________
- **Tanggal telaah (YYYY-MM-DD):** ______________________
- **Keputusan instrumen:** [ ] Setuju  [ ] Revisi
- **Catatan/revisi yang diminta:** __________________________________________________

| ID | Butir | Pilihan jawaban | Aturan penanda/ringkasan |
|---|---|---|---|
| PRP_01 | Pengasuh ini menunjukkan perhatian terhadap keadaan saya. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_02 | Pengasuh ini berusaha memahami alasan di balik perasaan atau tindakan saya. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_03 | Saya dapat meminta bantuan kepada pengasuh ini ketika membutuhkannya. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_04 | Pengasuh ini mendengarkan penjelasan saya sebelum mengambil kesimpulan. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_05 | Perbedaan pendapat dapat dibicarakan tanpa penghinaan. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_06 | Pengasuh ini menghargai privasi yang sesuai dengan usia dan situasi saya. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_07 | Aturan yang diterapkan dijelaskan dengan alasan yang dapat saya pahami. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_08 | Saya diberi kesempatan mengambil keputusan yang sesuai dengan kemampuan saya. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_09 | Ketika aturan dilanggar, konsekuensi disampaikan secara jelas dan proporsional. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |
| PRP_10 | Saya sering merasa direndahkan atau dipermalukan oleh pengasuh ini. | Skala 0–4 di atas; boleh kosong | Kelompok kekhawatiran, dilaporkan terpisah. |
| PRP_11 | Saya merasa harus menyembunyikan kesulitan karena takut pada reaksi pengasuh ini. | Skala 0–4 di atas; boleh kosong | Kelompok kekhawatiran, dilaporkan terpisah. |
| PRP_12 | Saya merasa aman menyampaikan bahwa saya tidak setuju atau tidak nyaman. | Skala 0–4 di atas; boleh kosong | Kelompok dukungan, dilaporkan terpisah. |

**Aturan ringkasan:** Kelompok “Dukungan, komunikasi, dan rasa aman” terdiri dari PRP_01–PRP_09 dan PRP_12. Kelompok “Pengalaman merendahkan/ketakutan” terdiri dari PRP_10–PRP_11. Laporkan jumlah jawaban, jumlah butir, dan rerata per kelompok secara terpisah. Tidak ada rerata keseluruhan, skor total, cut-off, atau diagnosis.

## 3. KSR-8 — Paket Kebutuhan, Dukungan, dan Rencana

- **Sesi:** Sesi 10/13
- **Status:** Eksploratif, belum tervalidasi; NONAKTIF
- **Administrasi:** Self-report frekuensi
- **Skoring:** Tidak ada skor total; sumber daya dan hambatan terpisah
- **Instruksi:** Pikirkan 30 hari terakhir. Gunakan skala frekuensi 0–4 untuk pernyataan. Pertanyaan tentang hambatan ditampilkan terpisah; tidak digabungkan dengan dukungan positif.
- **Skala untuk setiap butir:** 0 Tidak pernah; 1 Jarang; 2 Kadang-kadang; 3 Sering; 4 Hampir selalu.
- **Nama penelaah:** __________________________________
- **Tanggal telaah (YYYY-MM-DD):** ______________________
- **Keputusan instrumen:** [ ] Setuju  [ ] Revisi
- **Catatan/revisi yang diminta:** __________________________________________________

| ID | Butir | Pilihan jawaban | Aturan penanda/ringkasan |
|---|---|---|---|
| KSR_01 | Saya memiliki seseorang yang bersedia mendengarkan tanpa menghakimi. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_02 | Saya dapat menyampaikan kebutuhan emosional kepada orang yang saya percaya. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_03 | Saya mengetahui tempat atau orang yang dapat membantu kebutuhan praktis saya. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_04 | Saya dapat memperoleh informasi yang saya perlukan untuk mengambil keputusan. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_05 | Saya mengetahui cara mengakses layanan bantuan yang relevan. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_06 | Ada hambatan biaya, jarak, waktu, stigma, atau privasi yang menyulitkan saya memperoleh bantuan. | Skala 0–4 di atas; boleh kosong | Kelompok hambatan akses; tidak digabung dengan kelompok dukungan. |
| KSR_07 | Saya dapat menyebutkan satu langkah realistis yang ingin saya lakukan berikutnya. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |
| KSR_08 | Saya mengetahui bentuk dukungan yang paling sesuai dengan pilihan dan kebutuhan saya. | Skala 0–4 di atas; boleh kosong | Kelompok sumber daya/dukungan. |

**Aturan ringkasan:** “Sumber daya dan dukungan” terdiri dari KSR_01–KSR_05, KSR_07, KSR_08. “Hambatan akses dukungan” terdiri dari KSR_06. Laporkan kelompok terpisah. Tidak ada rerata keseluruhan, skor total, cut-off, atau diagnosis.

## 4. PRPS-8 — Panduan Riwayat Pengalaman Sulit

- **Sesi:** Sesi 2/25
- **Status:** Eksploratif, belum tervalidasi; NONAKTIF
- **Administrasi:** Wawancara naratif
- **Skoring:** Tidak ada
- **Instruksi:** Panduan percakapan naratif untuk responden dewasa tentang pengalaman sebelum usia 18 tahun. Jawab dengan kata-kata Anda sendiri; Anda boleh melewati pertanyaan, tidak menjelaskan detail, atau menghentikan percakapan kapan pun.
- **Jawaban:** Teks bebas, opsional; maksimum 4.000 karakter per butir. Tidak ada pilihan tertutup atau skala angka.
- **Nama penelaah:** __________________________________
- **Tanggal telaah (YYYY-MM-DD):** ______________________
- **Keputusan instrumen:** [ ] Setuju  [ ] Revisi
- **Catatan/revisi yang diminta:** __________________________________________________

| ID | Butir | Pilihan jawaban | Aturan penanda/ringkasan |
|---|---|---|---|
| PRPS_01 | Siapa saja orang dewasa yang berperan penting dalam merawat atau mendampingi Anda ketika tumbuh? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRPS_02 | Bagaimana Anda biasanya memperoleh perhatian, perlindungan, dan bantuan saat mengalami kesulitan? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRPS_03 | Adakah pengalaman di rumah, sekolah, atau lingkungan yang membuat Anda merasa tidak aman atau terancam? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; jangan menyimpulkan kejadian tanpa klarifikasi. |
| PRPS_04 | Adakah pengalaman ketika kebutuhan dasar, perawatan, atau perlindungan yang Anda perlukan tidak tersedia? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; jangan menyimpulkan kejadian tanpa klarifikasi. |
| PRPS_05 | Adakah pengalaman perlakuan yang melanggar batas tubuh, privasi, atau kehendak Anda yang ingin Anda bicarakan? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; jaga kendali responden untuk berhenti/melewati. |
| PRPS_06 | Apakah pengalaman masa lalu masih memengaruhi perasaan, hubungan, atau aktivitas Anda saat ini? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRPS_07 | Hal apa yang membantu Anda bertahan atau merasa lebih aman pada masa tersebut? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRPS_08 | Apakah ada topik yang ingin Anda bahas lebih lanjut, atau justru tidak ingin dibahas saat ini? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; hormati pilihan responden. |

**Aturan ringkasan:** Simpan respons naratif sesuai butir, jumlah dijawab dan dilewati. Tanpa skor, interpretasi otomatis, atau bukti bahwa suatu peristiwa benar terjadi.

## 5. PRNT-8 — Panduan Refleksi Naratif Terstruktur

- **Sesi:** Sesi 25
- **Status:** Eksploratif, belum tervalidasi; NONAKTIF
- **Administrasi:** Refleksi naratif
- **Skoring:** Tidak ada
- **Instruksi:** Gunakan situasi nyata yang dipilih responden dan jawab dengan kata-kata sendiri. Responden boleh menjawab singkat, melewati pertanyaan, atau menghentikan pengisian.
- **Jawaban:** Teks bebas, opsional; maksimum 4.000 karakter per butir. Tidak ada pilihan tertutup atau skala angka.
- **Nama penelaah:** __________________________________
- **Tanggal telaah (YYYY-MM-DD):** ______________________
- **Keputusan instrumen:** [ ] Setuju  [ ] Revisi
- **Catatan/revisi yang diminta:** __________________________________________________

| ID | Butir | Pilihan jawaban | Aturan penanda/ringkasan |
|---|---|---|---|
| PRNT_01 | Ceritakan satu situasi baru-baru ini yang cukup menyita pikiran Anda. | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_02 | Apa yang menurut Anda paling penting untuk dipahami orang lain tentang situasi tersebut? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_03 | Perasaan apa yang muncul ketika situasi itu terjadi? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_04 | Kebutuhan apa yang belum terpenuhi atau paling ingin Anda perhatikan? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_05 | Pilihan apa saja yang sempat Anda pertimbangkan? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_06 | Apa yang membuat suatu pilihan terasa lebih mudah atau lebih sulit dilakukan? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_07 | Siapa atau hal apa yang dapat membantu Anda menghadapi situasi tersebut? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |
| PRNT_08 | Langkah kecil apa yang ingin Anda pertimbangkan setelah percakapan ini? | Teks bebas opsional; boleh dilewati | Ringkasan naratif saja; tanpa skor. |

**Aturan ringkasan:** Simpan respons naratif sesuai butir, jumlah dijawab dan dilewati. Tanpa skor, cut-off, atau diagnosis.

---

## Matriks uji staging sintetis — wajib diisi sebelum dinyatakan lulus

| Area | Skenario minimum | Hasil (Lulus/Gagal/Belum diuji) | Bukti/log tanpa data pribadi | Catatan |
|---|---|---|---|---|
| Gerbang instrumen | Semua lima instrumen tetap nonaktif dan tidak terlihat pada alur klien | Belum diuji |  |  |
| Simpan draf | Akun klien sintetis menyimpan draf; muat ulang mempertahankan jawaban | Belum diuji |  |  |
| Lanjutkan | Akun klien sintetis melanjutkan draf yang sama tanpa duplikasi | Belum diuji |  |  |
| Kirim | Pengiriman sintetis berhasil; pengiriman ulang idempoten | Belum diuji |  |  |
| Dashboard | Akun konselor uji melihat rekaman sintetis yang benar dan tidak dapat melihat data akun lain | Belum diuji |  |  |
| P3K-10 penanda | Setiap kondisi penanda positif dan negatif diuji; P3K_09=Ya menjadi prioritas | Belum diuji |  |  |
| Notifikasi konselor | Notifikasi internal masuk sekali; tidak memuat jawaban sensitif; retry tidak menggandakan | Belum diuji |  |  |
| Arahan klien | Arahan bantuan tampil pada simulasi klien untuk kondisi penanda; tidak tampil sebagai klaim diagnosis | Belum diuji |  |  |
| Kegagalan | Simulasikan kegagalan simpan, notifikasi, jaringan, autentikasi, dan dashboard | Belum diuji |  |  |
| Isolasi | Semua operasi memakai akun/ID sintetis dan penyimpanan preview terpisah | Belum diuji |  |  |
| Produksi | Tidak ada deploy, perubahan konfigurasi, atau aktivasi produksi dari pekerjaan ini | Dibatasi oleh prosedur |  |  |

## Persetujuan telaah keseluruhan

- **Nama penelaah utama:** __________________________________
- **Tanggal:** __________________
- **Keputusan keseluruhan:** [ ] Setuju untuk tahap telaah berikutnya  [ ] Revisi diperlukan
- **Catatan:** ______________________________________________________________

**Peringatan rilis:** Kolom “Setuju” hanya menyatakan telaah atas isi draf. Tidak memberi izin untuk mengaktifkan instrumen, membuka akses klien, mengubah gerbang produksi, atau melakukan deployment produksi. Aktivasi memerlukan keputusan terpisah setelah telaah klinis, psikometrik, hukum/lisensi, privasi, keselamatan, dan uji penerimaan.
