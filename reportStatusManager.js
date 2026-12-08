/* Server-authoritative status lifecycle for per-session clinical reports. */
(function (root) {
  "use strict";
  async function request(url, token, options) {
    const response = await fetch(url, Object.assign({}, options || {}, {
      headers: Object.assign({ Accept: "application/json", Authorization: "Bearer " + token }, options && options.headers || {})
    }));
    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.ok !== true) {
      const error = new Error(data && data.message || "Status laporan gagal diproses.");
      error.code = data && data.code || "REPORT_STATUS_ERROR";
      error.details = data || {};
      throw error;
    }
    return data;
  }
  function endpoint(clientId, sessionKey) {
    return "/api/report?clientId=" + encodeURIComponent(clientId) +
      "&sessionKey=" + encodeURIComponent(sessionKey);
  }
  async function load(clientId, sessionKey, token) {
    return request(endpoint(clientId, sessionKey), token);
  }
  async function update(clientId, sessionKey, token, payload) {
    return request("/api/report", token, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.assign({ clientId, sessionKey }, payload || {}))
    });
  }
  root.ClinicalReportStatusManager = {
    load,
    saveDraft: (clientId, sessionKey, token) => update(clientId, sessionKey, token, { action: "save_draft" }),
    saveSections: (clientId, sessionKey, token, sections, expectedRevision) =>
      update(clientId, sessionKey, token, { action: "save_sections", sections, expectedRevision }),
    finalize: (clientId, sessionKey, token, examinerName, flagAcknowledged) =>
      update(clientId, sessionKey, token, { action: "finalize", examinerName, flagAcknowledged: flagAcknowledged === true }),
    reopen: (clientId, sessionKey, token, reason) =>
      update(clientId, sessionKey, token, { action: "reopen", reason })
  };
})(typeof window !== "undefined" ? window : globalThis);
