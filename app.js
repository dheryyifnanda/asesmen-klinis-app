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

function generateClientId() {
  return "CLI-" + Math.random().toString(36).substring(2, 7).toUpperCase();
}

function getInitialClientId() {
  try {
    var params = new URLSearchParams(window.location.search);
    var fromUrl = (params.get("client") || params.get("clientId") || "").trim();
    if (fromUrl) return fromUrl;
  } catch (e) {}

  var saved = "";
  try {
    saved = sessionStorage.getItem("asesmen_client_id") || "";
  } catch (e) {}
  if (saved) return saved;

  var generated = generateClientId();
  try {
    sessionStorage.setItem("asesmen_client_id", generated);
  } catch (e) {}
  return generated;
}

function saveClientIdToStorage(id) {
  try {
    sessionStorage.setItem("asesmen_client_id", id);
  } catch (e) {}
}

function getSavedCounselorToken() {
  try {
    return sessionStorage.getItem("asesmen_counselor_token") || "";
  } catch (e) {
    return "";
  }
}

function setSavedCounselorToken(token) {
  try {
    if (token) {
      sessionStorage.setItem("asesmen_counselor_token", token);
    } else {
      sessionStorage.removeItem("asesmen_counselor_token");
    }
  } catch (e) {}
}

const state = {
  clientId: getInitialClientId(),
  counselorToken: getSavedCounselorToken(),
  meta: {
    clientName: "",
    normalizedClientName: "",
    ageGender: "",
    eduJob: "",
    activeSessionKey: "sesi1",
    examiner: ""
  },
  serverRecord: {
    clientId: "",
    clientName: "",
    allowedSession: "sesi1",
    completedSessions: [],
    lockedByName: false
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
  clinicianUnlocked: Boolean(getSavedCounselorToken()),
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

function getClientShareUrl() {
  try {
    var u = new URL(window.location.href);
    u.searchParams.set("client", state.clientId);
    u.searchParams.set("session", state.meta.activeSessionKey || "sesi1");
    return u.toString();
  } catch (e) {
    return window.location.origin + window.location.pathname + "?client=" + encodeURIComponent(state.clientId);
  }
}

function updateShareLinkUI() {
  var idInput = el("client-id-custom-input");
  var linkInput = el("client-share-link-input");
  if (idInput && document.activeElement !== idInput) {
    idInput.value = state.clientId;
  }
  if (linkInput) {
    linkInput.value = getClientShareUrl();
  }
}

function applyServerRecordToState(record) {
  if (!record) return;
  state.serverRecord = record;
  state.clientId = record.clientId || state.clientId;
  saveClientIdToStorage(state.clientId);

  var completed = Array.isArray(record.completedSessions) ? record.completedSessions : [];
  var norm = normalizeName(record.clientName || state.meta.clientName);

  if (record.clientName && !el("client-full-name").value.trim()) {
    el("client-full-name").value = record.clientName;
  }
  if (record.clientName) {
    state.meta.clientName = record.clientName;
    state.meta.normalizedClientName = normalizeName(record.clientName);
  }
  if (norm) {
    state.completedByClient[norm] = completed.slice();
  }

  state.lockedOtherSessionsForClient = Boolean(record.lockedByName);
  var allowed = record.allowedSession || "sesi1";

  state.sessionAccess = {
    sesi1: allowed === "sesi1",
    sesi2: allowed === "sesi2",
    sesi3: allowed === "sesi3"
  };

  if (["sesi1", "sesi2", "sesi3"].indexOf(allowed) !== -1) {
    state.meta.activeSessionKey = allowed;
    state.selectedIds = SESSION_CONFIG[allowed].instruments.slice();
  }
  updateShareLinkUI();
}

async function syncClientSessionFromServer() {
  if (!state.clientId) return;
  try {
    var res = await fetch("/api/client-session?clientId=" + encodeURIComponent(state.clientId), {
      method: "GET",
      headers: { Accept: "application/json" }
    });
    if (!res.ok) return;
    var data = await res.json();
    if (data && data.ok && data.record) {
      applyServerRecordToState(data.record);
      renderSessionCards();
      if (state.clinicianUnlocked) {
        renderClinicianReport();
      }
    }
  } catch (e) {
    // Tetap berjalan menggunakan state lokal jika endpoint belum aktif
  }
}

async function pushClientProgressToServer(payload) {
  if (!state.clientId) return null;
  try {
    var res = await fetch("/api/client-session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        clientId: state.clientId,
        clientName: payload.clientName !== undefined ? payload.clientName : state.meta.clientName,
        sessionKey: payload.sessionKey || state.meta.activeSessionKey,
        completed: Boolean(payload.completed),
        submission: payload.submission || null
      })
    });
    var data = await res.json().catch(function () { return null; });
    if (res.ok && data && data.ok && data.record) {
      applyServerRecordToState(data.record);
      renderSessionCards();
      return data.record;
    }
    return null;
  } catch (e) {
    return null;
  }
}

async function requestCounselorLogin(password) {
  var res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password: password })
  });
  var data = await res.json().catch(function () { return {}; });
  if (!res.ok || !data.ok || !data.token) {
    throw new Error(data.message || "Login konselor gagal.");
  }
  return data.token;
}

async function requestAllowSessionOnServer(targetSession) {
  if (!state.counselorToken) {
    throw new Error("Token login konselor tidak ditemukan. Silakan login ulang.");
  }
  var res = await fetch("/api/allow-session", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + state.counselorToken
    },
    body: JSON.stringify({
      clientId: state.clientId,
      targetSession: targetSession
    })
  });
  var data = await res.json().catch(function () { return {}; });
  if (!res.ok || !data.ok || !data.record) {
    throw new Error(data.message || "Gagal memperbarui izin sesi di server.");
  }
  applyServerRecordToState(data.record);
  return data.record;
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
    portal: "Portal Klien (" + state.clientId + ") - Sesi 1 Terbuka, Sesi 2 & 3 Terkunci",
    consent: "Mode Klien - " + (cfg ? cfg.label : "Sesi"),
    quiz: "Mode Klien - Pengisian " + (cfg ? cfg.label : "Sesi"),
    done: "Mode Klien - Sesi Selesai",
    clinician: "Dashboard Konselor - Kontrol Sesi, Link Klien & Cetak PDF"
  };
  el("mode-subtitle").textContent = subtitles[viewName] || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function isSessionAllowedForClient(sessionKey, normName) {
  var lookupName = normName || state.meta.normalizedClientName;
  var doneList = lookupName ? (state.completedByClient[lookupName] || []) : [];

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

  var currentNorm = normalizeName(el("client-full-name").value) || state.meta.normalizedClientName;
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

async function handleSelectSession(sessionKey) {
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
    state.meta.normalizedClientName !== normName
  ) {
    el("portal-error").textContent = "Sesi ini sudah dikunci untuk nama klien yang terdaftar (" + state.meta.clientName + ").";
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

  await pushClientProgressToServer({
    clientId: state.clientId,
    clientName: rawName,
    sessionKey: sessionKey,
    completed: false
  });

  state.selectedIds = SESSION_CONFIG[sessionKey].instruments.slice();
  el("consent-session-badge").textContent = SESSION_CONFIG[sessionKey].label + ": " + SESSION_CONFIG[sessionKey].title;
  el("consent-client-name").textContent = rawName;
  el("consent-checkbox").checked = false;
  el("consent-error").classList.add("hidden");
  showView("consent");
}

function buildQuestionQueue() {
  var queue = [];
  state.answers = {};
  state.bullyingContextAnswers = ["", "", "", ""];

  state.selectedIds.forEach(function (id, secIdx) {
    var inst = typeof INSTRUMENTS !== "undefined" ? INSTRUMENTS[id] : null;
    if (!inst) return;

    if (inst.type === "dual-parent") {
      state.answers[id] = inst.items.map(function () {
        return { ibu: null, ayah: null };
      });
    } else {
      state.answers[id] = inst.items.map(function () {
        return null;
      });
    }

    inst.items.forEach(function (qText, idx) {
      queue.push({
        kind: inst.type === "dual-parent" ? "dual-parent" : "standard",
        instrumentId: id,
        itemIndex: idx,
        questionText: qText,
        scale: inst.scale,
        instruction: inst.clientInstruction,
        sectionTitle: "Bagian " + (secIdx + 1) + ": " + inst.title
      });
    });

    if (inst.type === "bullying") {
      queue.push({
        kind: "bullying-context",
        instrumentId: id,
        itemIndex: inst.items.length,
        questionText: "Pertanyaan Kontekstual (Diisi Bila Ada Pengalaman Perundungan)",
        questions: inst.contextualQuestions,
        instruction: "Tuliskan jawaban singkat pada poin yang relevan dengan pengalaman Anda.",
        sectionTitle: "Bagian " + (secIdx + 1) + ": " + inst.title
      });
    }
  });

  state.queue = queue;
  state.currentIndex = 0;
}

function renderCurrentQuestion() {
  var item = state.queue[state.currentIndex];
  if (!item) return;

  var total = state.queue.length;
  var pct = Math.round(((state.currentIndex + 1) / total) * 100);

  el("quiz-section-badge").textContent = item.sectionTitle;
  el("quiz-progress-text").textContent = "Langkah " + (state.currentIndex + 1) + " dari " + total + " (" + pct + "%)";
  el("quiz-progress-bar").style.width = pct + "%";
  el("quiz-instruction").textContent = item.instruction;
  el("quiz-question-text").textContent =
    item.kind === "bullying-context"
      ? item.questionText
      : (item.itemIndex + 1) + ". " + item.questionText;

  var optionsBox = el("quiz-options");
  optionsBox.innerHTML = "";

  if (item.kind === "standard") {
    var currentAnswer = state.answers[item.instrumentId][item.itemIndex];
    item.scale.forEach(function (opt) {
      var isSelected = currentAnswer === opt.value;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "w-full text-left px-4 py-3.5 rounded-xl border flex items-center justify-between gap-3 transition cursor-pointer " + (
        isSelected
          ? "bg-cornflower border-cornflower text-white font-semibold shadow-sm"
          : "glass-card hover:bg-white/90 text-slate-800"
      );
      btn.innerHTML =
        '<span class="text-sm">' + escapeHtml(opt.label) + "</span>" +
        '<span class="text-xs px-2.5 py-0.5 rounded-full ' + (isSelected ? "bg-white/20 text-white" : "bg-cornflower-light text-cornflower-deep font-semibold") + '">' +
          opt.value +
        "</span>";

      btn.addEventListener("click", function () {
        state.answers[item.instrumentId][item.itemIndex] = opt.value;
        renderCurrentQuestion();
      });

      optionsBox.appendChild(btn);
    });
    el("btn-next-question").disabled = currentAnswer === null;
  } else if (item.kind === "dual-parent") {
    var currentPair = state.answers[item.instrumentId][item.itemIndex] || { ibu: null, ayah: null };
    ["ibu", "ayah"].forEach(function (role) {
      var roleLabel = role === "ibu" ? "Figur Ibu (atau Pengganti Ibu)" : "Figur Ayah (atau Pengganti Ayah)";
      var block = document.createElement("div");
      block.className = "glass-card p-4 rounded-xl space-y-2.5";
      block.innerHTML = '<div class="text-xs font-bold uppercase tracking-wider text-cornflower-deep">' + roleLabel + "</div>";

      var grid = document.createElement("div");
      grid.className = "grid grid-cols-2 sm:grid-cols-4 gap-2";

      item.scale.forEach(function (opt) {
        var selected = currentPair[role] === opt.value;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "px-3 py-2.5 rounded-xl border text-xs font-medium text-center transition cursor-pointer " + (
          selected
            ? "bg-cornflower border-cornflower text-white font-bold shadow-sm"
            : "bg-white/80 border-white/80 hover:border-cornflower text-slate-700"
        );
        b.textContent = opt.value + " - " + opt.label;
        b.addEventListener("click", function () {
          state.answers[item.instrumentId][item.itemIndex][role] = opt.value;
          renderCurrentQuestion();
        });
        grid.appendChild(b);
      });

      block.appendChild(grid);
      optionsBox.appendChild(block);
    });
    el("btn-next-question").disabled = currentPair.ibu === null || currentPair.ayah === null;
  } else if (item.kind === "bullying-context") {
    item.questions.forEach(function (qLabel, qIdx) {
      var wrap = document.createElement("div");
      wrap.className = "space-y-1";
      wrap.innerHTML =
        '<label class="block text-xs font-semibold text-slate-700">' + escapeHtml(qLabel) + "</label>" +
        '<input type="text" value="' + escapeHtml(state.bullyingContextAnswers[qIdx]) + '" placeholder="Tulis jawaban singkat atau kosongkan..." class="glass-input w-full px-3.5 py-2 rounded-xl focus:outline-none text-sm" />';
      wrap.querySelector("input").addEventListener("input", function (e) {
        state.bullyingContextAnswers[qIdx] = e.target.value;
      });
      optionsBox.appendChild(wrap);
    });
    el("btn-next-question").disabled = false;
  }

  el("btn-prev-question").disabled = state.currentIndex === 0;
  el("btn-next-question").textContent = state.currentIndex === total - 1 ? "Selesai & Kirim" : "Berikutnya";
}

async function completeActiveSession() {
  var norm = state.meta.normalizedClientName;
  var activeKey = state.meta.activeSessionKey;
  if (norm && activeKey) {
    if (!state.completedByClient[norm]) {
      state.completedByClient[norm] = [];
    }
    if (state.completedByClient[norm].indexOf(activeKey) === -1) {
      state.completedByClient[norm].push(activeKey);
    }
  }

  var scores = computeScores();
  await pushClientProgressToServer({
    clientId: state.clientId,
    clientName: state.meta.clientName,
    sessionKey: activeKey,
    completed: true,
    submission: {
      meta: state.meta,
      answers: state.answers,
      bullyingContextAnswers: state.bullyingContextAnswers,
      scores: scores
    }
  });

  state.noteManuallyEdited = false;
  renderSessionCards();
  showView("done");
}

function computeScores() {
  var results = {};
  state.selectedIds.forEach(function (id) {
    var inst = typeof INSTRUMENTS !== "undefined" ? INSTRUMENTS[id] : null;
    if (!inst || typeof inst.score !== "function") return;
    if (inst.type === "dual-parent") {
      results[id] = inst.score(state.answers[id] || []);
    } else if (inst.type === "bullying") {
      var ansB = (state.answers[id] || []).map(function (v) { return v === null ? 0 : v; });
      results[id] = inst.score(ansB, state.bullyingContextAnswers);
    } else {
      var ans = (state.answers[id] || []).map(function (v) { return v === null ? 0 : v; });
      results[id] = inst.score(ans);
    }
  });
  return results;
}

function generateInterventions(scores) {
  var alerts = [];
  var recs = [];

  if (scores["PHQ-9"] && scores["PHQ-9"].item9 >= 1) {
    alerts.push({
      type: "critical",
      title: "PERINGATAN RISIKO KRITIS (PHQ-9 Item 9 >= 1)",
      detail: "Prioritaskan asesmen risiko bunuh diri mendalam, penyusunan Safety Plan, dan dukungan/rujukan darurat."
    });
  }

  var highPcl = scores["PCL-5"] && scores["PCL-5"].total >= 31;
  var modPcl = scores["PCL-5"] && scores["PCL-5"].total >= 20;
  var highAce = scores["ACES"] && scores["ACES"].total >= 4;
  var modAce = scores["ACES"] && scores["ACES"].total >= 1;
  var highBully = scores["BULLYING"] && scores["BULLYING"].total >= 8;
  var highParentNeg = scores["POLA-ASUH"] && scores["POLA-ASUH"].severity === "severe";
  var highDers = scores["DERS-16"] && scores["DERS-16"].total >= 56;

  var severeDistress =
    highDers ||
    (scores["DASS-21"] && scores["DASS-21"].severity === "severe") ||
    (scores["PHQ-9"] && scores["PHQ-9"].severity === "
