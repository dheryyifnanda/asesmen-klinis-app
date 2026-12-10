/* Additional assessment catalog.
 * These are planning records only: no copyrighted/proprietary item text is stored here.
 * All new sessions remain non-launchable until local-language validation, licensing,
 * deterministic scoring, safety review, and server-side allowlisting are complete.
 */
(function (root) {
  "use strict";
  root.ADDITIONAL_SESSION_CATALOG = [
    {
      key: "sesi5", requestedSession: 3, label: "Sesi 5",
      title: "Afek, Depresi & Regulasi Emosi",
      subtitle: "PHQ-9, MDQ, I-PANAS-SF, PANAS & DERS-18 · 72 butir",
      totalItems: 72, totalItemsLabel: "72 butir",
      instruments: [
        { id: "PHQ-9", items: 9 }, { id: "MDQ", items: 15 },
        { id: "I-PANAS-SF", items: 10 }, { id: "PANAS", items: 20 },
        { id: "DERS-18", items: 18 }
      ],
      reviewFlags: [
        "I-PANAS-SF dan PANAS mengukur afek dengan format berbeda; skor harus dilaporkan terpisah.",
        "PHQ-9 memerlukan alur tindak lanjut keselamatan untuk respons item 9."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi6", requestedSession: 4, label: "Sesi 6",
      title: "Depresi, Bipolaritas, Mood & Regulasi Emosi",
      subtitle: "BDI-II, MDQ, BRUMS & DERS-18 · 78 butir",
      totalItems: 78, totalItemsLabel: "78 butir",
      instruments: [
        { id: "BDI-II", items: 21 }, { id: "MDQ", items: 15 },
        { id: "BRUMS", items: 24 }, { id: "DERS-18", items: 18 }
      ],
      reviewFlags: [
        "MDQ dan DERS-18 juga muncul pada sesi lain; perlakukan sebagai pengukuran berulang dengan alasan dan waktu ukur yang jelas.",
        "BDI-II merupakan instrumen berlisensi; penggunaan digital memerlukan izin pemegang hak."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi7", requestedSession: 5, label: "Sesi 7",
      title: "Bipolaritas, Mood & Temperamen",
      subtitle: "BDI-II, HCL-32, POMS-SF & TEMPS-A Singkat · 122 butir",
      totalItems: 122, totalItemsLabel: "122 butir",
      instruments: [
        { id: "BDI-II", items: 21 }, { id: "HCL-32", items: 32 },
        { id: "POMS-SF", items: 30 }, { id: "TEMPS-A Singkat", items: 39 }
      ],
      reviewFlags: [
        "BDI-II berulang dari sesi sebelumnya; tentukan interval dan tujuan pengukuran ulang."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi8", requestedSession: 6, label: "Sesi 8",
      title: "Ciri Kepribadian",
      subtitle: "PID-5-BF (25) atau PDQ-4 (99) · pilih salah satu",
      totalItems: null, totalItemsLabel: "25 atau 99 butir — alternatif",
      alternatives: [
        { id: "PID-5-BF", items: 25 },
        { id: "PDQ-4", items: 99 }
      ],
      reviewFlags: [
        "PID-5-BF versi dewasa adalah 25 butir, bukan 99; PDQ-4 berjumlah 99 butir.",
        "Keduanya merupakan pendekatan berbeda dan tidak boleh digabung sebagai satu skor."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi9", requestedSession: 7, label: "Sesi 9",
      title: "Skrining Gejala Borderline",
      subtitle: "MSI-BPD · 10 butir",
      totalItems: 10, totalItemsLabel: "10 butir",
      instruments: [{ id: "MSI-BPD", items: 10 }],
      reviewFlags: [
        "Hasil merupakan skrining dan perlu wawancara klinis; bukan diagnosis otomatis."
      ],
      enabled: false, status: "pending_validation_and_license"
    },
    {
      key: "sesi10", requestedSession: 8, label: "Sesi 10",
      title: "Asesmen Kepribadian Komprehensif",
      subtitle: "PAI (Personality Assessment Inventory) · 344 butir",
      totalItems: 344, totalItemsLabel: "344 butir",
      instruments: [{ id: "PAI", items: 344 }],
      reviewFlags: [
        "PAI merupakan instrumen komersial/proprietary; wajib memperoleh lisensi dan memastikan kualifikasi pengguna serta keamanan materi tes."
      ],
      enabled: false, status: "blocked_pending_publisher_license"
    },
    {
      key: "sesi11", requestedSession: 9, label: "Sesi 11",
      title: "Asesmen Lanjutan Gejala & Pola Kepribadian",
      subtitle: "Pilihan instrumen alternatif · jumlah butir perlu ditetapkan",
      totalItems: null, totalItemsLabel: "Belum ditetapkan — kombinasi 119–321 butir jika pasangan duplikat dihitung dua kali",
      alternatives: [
        [{ id: "OCI-R", items: 18 }, { id: "Y-BOCS SR", items: 10 }],
        [{ id: "PQ-B", items: 21 }, { id: "CAPE", items: 42 }],
        [{ id: "PNI", items: 52 }, { id: "NPI-16", items: 16 }],
        [{ id: "LSRP", items: 26 }, { id: "SRP-SF", items: 29 }],
        [{ id: "DSM-5 Level 1", items: 23 }, { id: "SCL-90-R", items: 90 }],
        [{ id: "DSM-5 Level 1", items: 23 }, { id: "SCL-90-R", items: 90 }]
      ],
      reviewFlags: [
        "Pasangan DSM-5 Level 1/SCL-90-R tercantum dua kali pada rancangan awal; perlu dikonfirmasi apakah duplikasi disengaja.",
        "Dengan enam pasangan termasuk duplikasi, rentang jumlah butir adalah 119–321, bukan 327.",
        "Jika pasangan yang terduplikasi dihapus, rentangnya menjadi 96–231 butir."
      ],
      enabled: false, status: "blocked_pending_design_review"
    }
  ];
})(window);
