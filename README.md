# Asesmen Klinis & Dukungan Intervensi (`asesmen-klinis-app`)

Aplikasi web asesmen kesehatan mental berbasis standar psikometri internasional dengan skoring otomatis, deteksi *red flag* klinis, dan rekomendasi arah intervensi bertahap (*stepped-care*). Dirancang dengan antarmuka dasar putih (`#FFFFFF`) dan aksen *cornflower blue* (`#6495ED`), siap dideploy ke **GitHub + Cloudflare Pages** serta dibungkus menjadi aplikasi Android (`.apk`).

## Instrumen Klinis Terintegrasi
1. **WHO-5** (5 item) — Indeks Kesejahteraan Psikologis (*Well-being*, skor persentase $0\text{–}100\%$, *cut-off* $< 50\%$ indikasi skrining lanjutan / $\le 28$ indikasi depresi klinis).
2. **PHQ-9** (9 item) — Keparahan gejala depresi ($0\text{–}27$) dengan deteksi khusus **Item 9** (*ideasi menyakiti diri / bunuh diri*).
3. **GAD-7** (7 item) — Kecemasan umum ($0\text{–}21$, *cut-off* klinis $\ge 10$).
4. **DASS-21** (21 item) — Subskala Depresi, Kecemasan, dan Stres (masing-masing dikalikan $2$ sesuai norma DASS-21).
5. **ACEs** (10 item) — Pengalaman buruk masa kecil sebelum usia $18$ tahun ($0\text{–}10$, risiko tinggi pada skor $\ge 4$).
6. **PCL-5** (20 item) — Gejala stres pasca-trauma ($0\text{–}80$, *cut-off* probable PTSD $\ge 33$ beserta pemetaan klaster B, C, D, dan E).

## Alur Penggunaan
1. **Pengaturan Paket (Pra-Sesi):** Klinisi memasukkan kode/inisial klien dan memilih instrumen yang akan diujikan.
2. **Mode Klien:** *Informed consent* digital diikuti pengisian satu soal per layar dengan *progress bar* tanpa menampilkan nama tes atau skor kepada klien.
3. **Dashboard Klinisi (PIN):** Terproteksi PIN (`1234` pada `app.js`, disarankan diganti), menampilkan skor otomatis, peringatan klinis, rekomendasi intervensi bertahap (mengutamakan stabilisasi & regulasi emosi sebelum eksplorasi mendalam), serta fitur salin ringkasan dan kirim ke WhatsApp.

## Struktur Direktori
```text
asesmen-klinis-app/
├── index.html      # Antarmuka utama (Mode Klien & Dashboard Klinisi)
├── instruments.js  # Bank soal & fungsi skoring psikometris
├── app.js          # Logika alur sesi, peringatan risiko & rekomendasi intervensi
└── README.md       # Dokumentasi proyek
