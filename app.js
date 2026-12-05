const CLINICIAN_PIN = "1611";

const SESSION_CONFIG = {
  sesi1: {
    key: "sesi1",
    label: "Sesi 1",
    title: "Trauma & Regulasi",
    subtitle: "DERS-16, LEC-5 & PCL-5",
    instruments: ["DERS-16", "LEC-5", "PCL-5"]
  },
  sesi2: {
    key: "sesi2",
    label: "Sesi 2",
    title: "Perkembangan & Relasi",
    subtitle: "ACEs, Pola Asuh, Bullying & ECR-12",
    instruments: ["ACES", "POLA-ASUH", "BULLYING", "ECR-12"]
  },
  sesi3: {
    key: "sesi3",
    label: "Sesi 3",
    title: "Kondisi Terkini",
    subtitle: "WHO-5, PHQ-9, GAD-7 & DASS-21",
    instruments: ["WHO-5", "PHQ-9", "GAD-7", "DASS-21"]
  }
};

const state = {
  meta: {
    clientName: "",
    normalizedClientName: "",
    ageGender: "",
    eduJob: "",
    activeSessionKey: "sesi1",
    examiner: ""
  },
  sessionAccess: {
    sesi1: true,
    sesi2: false,
    sesi3: false
  },
  completedByClient: {},
  lockedOtherSessionsForClient: false,
  selectedIds: ["DERS-16", "LEC-5", "PCL-5"],
  queue: [],
  currentIndex: 0,
  answers: {},
  bullyingContextAnswers: ["", "", "", ""],
  clinicianUnlocked: false,
  lastComputed: null,
  noteManuallyEdited: false
};

function el(id) {
  return document.getElementById(id);
}

function normalizeName(name) {
  return String(name || "").trim().toLowerCase().replace(/\s+/g, " ");
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showView(viewName) {
  ["portal", "consent", "quiz", "done", "clinician"].forEach(function (v) {
    var node = el("view-" + v);
    if (node) {
      node.classList.toggle("hidden", v !== viewName);
    }
  });

  var cfg = SESSION_CONFIG[state.meta.activeSessionKey];
  var subtitles = {
    portal: "Portal Klien - Sesi 1 Terbuka, Sesi 2 & 3 Terkunci",
    consent: "Mode Klien - " + (cfg ? cfg.label : "Sesi"),
    quiz: "Mode Klien - Pengisian " + (cfg ? cfg.label : "Sesi"),
    done: "Mode Klien - Sesi Selesai",
    clinician: "Dashboard Konselor - Kontrol Sesi, Skoring & Cetak PDF"
  };
  el("mode-subtitle").textContent = subtitles[viewName] || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function isSessionAllowedForClient(sessionKey, normName) {
  var doneList = normName ? (state.completedByClient[normName] || []) : [];

  if (sessionKey === "sesi2") {
    return Boolean(state.sessionAccess.sesi2 && doneList.indexOf("sesi1") !== -1 && doneList.indexOf("sesi2") === -1);
  }
  if (sessionKey === "sesi3") {
    return Boolean(state.sessionAccess.sesi3 && doneList.indexOf("sesi2") !== -1 && doneList.indexOf("sesi3") === -1);
  }
  if (sessionKey === "sesi1") {
    return Boolean(state.sessionAccess.sesi1 && (doneList.indexOf("sesi1") === -1 || state.lockedOtherSessionsForClient === false));
  }
  return false;
}

function renderSessionCards() {
  var grid = el("session-cards-grid");
  if (!grid) return;
  grid.innerHTML = "";

  var currentNorm = normalizeName(el("client-full-name").value);
  var doneList = currentNorm ? (state.completedByClient[currentNorm] || []) : [];

  ["sesi1", "sesi2", "sesi3"].forEach(function (key) {
    var cfg = SESSION_CONFIG[key];
    var isCompleted = doneList.indexOf(key) !== -1;
    var isAllowed = isSessionAllowedForClient(key, currentNorm) && !isCompleted;

    var statusLabel = "Terkunci";
    var statusClass = "bg-white/60 text-slate-500 border-slate-200/80";
    var cardClass = "glass-card opacity-75";
    var btnClass = "bg-slate-200/80 text-slate-500 cursor-not-allowed";
    var btnText = "Terkunci";

    if (isCompleted) {
      statusLabel = "Selesai Diisi";
      statusClass = "bg-emerald-50/90 text-emerald-700 border-emerald-200";
      cardClass = "glass-card border-emerald-300/70";
      btnClass = "bg-emerald-600 text-white cursor-not-allowed";
      btnText = "Sudah Selesai";
    } else if (isAllowed) {
      statusLabel = "Terbuka untuk Diisi";
      statusClass = "bg-cornflower-light/90 text-cornflower-deep border-cornflower-soft";
      cardClass = "glass-card border-cornflower/60";
      btnClass = "bg-cornflower hover:bg-cornflower-dark text-white shadow-sm cursor-pointer";
      btnText = "Mulai " + cfg.label + " ->";
    }

    var card = document.createElement("div");
    card.className = "rounded-2xl p-4 flex flex-col justify-between gap-4 transition " + cardClass;
    card.innerHTML =
      "<div>" +
        '<div class="flex items-center justify-between gap-2 mb-2">' +
          '<span class="text-xs font-extrabold uppercase tracking-wider text-cornflower-deep">' + cfg.label + "</span>" +
          '<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ' + statusClass + '">' + statusLabel + "</span>" +
        "</div>" +
        '<h3 class="text-base font-bold text-slate-900">' + cfg.title + "</h3>" +
        '<p class="text-xs text-slate-600 mt-1">' + cfg.subtitle + "</p>" +
      "</div>" +
      '<button type="button" data-session-key="' + key + '" ' + (isAllowed ? "" : "disabled") + ' class="w-full py-2.5 px-3 rounded-xl text-xs font-semibold transition ' + btnClass + '">' +
        btnText +
      "</button>";

    var btn = card.querySelector("button");
    if (isAllowed) {
      btn.addEventListener("click", function () {
        handleSelectSession(key);
      });
    }

    grid.appendChild(card);
  });
}

function handleSelectSession(sessionKey) {
  var rawName = el("client-full-name").value.trim();
  var normName = normalizeName(rawName);

  if (!rawName) {
    el("portal-error").textContent = "Silakan masukkan Nama Lengkap Anda terlebih dahulu sebelum membuka sesi.";
    el("portal-error").classList.remove("hidden");
    return;
  }

  if (
    state.lockedOtherSessionsForClient &&
    state.meta.normalizedClientName &&
    sessionKey !== state.meta.activeSessionKey
  ) {
    el("portal-error").textContent = "Akses untuk " + rawName + " hanya dibuka pada " + SESSION_CONFIG[state.meta.activeSessionKey].label + ". Sesi lainnya terkunci.";
    el("portal-error").classList.remove("hidden");
    return;
  }

  if (!isSessionAllowedForClient(sessionKey, normName)) {
    el("portal-error").textContent = SESSION_CONFIG[sessionKey].label + " belum terbuka atau sudah selesai diisi.";
    el("portal-error").classList.remove("hidden");
    return;
  }

  el("portal-error").classList.add("hidden");

  state.meta.clientName = rawName;
  state.meta.normalizedClientName = normName;
  state.meta.ageGender = el("client-age-gender").value.trim();
  state.meta.eduJob = el("client-edu-job").value.trim();
  state.meta.activeSessionKey = sessionKey;
  state.lockedOtherSessionsForClient = true;
  state.noteManuallyEdited = false;

  ["sesi1", "sesi2", "sesi3"].forEach(function (k) {
    if (k !== sessionKey) {
      state.sessionAccess[k] = false;
    }
  });

  state.selectedIds = SESSION_CONFIG
