(function (root, factory) {
  "use strict";
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.DashboardNavigationCore = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  function select(nav, content, sectionId) {
    if (!nav || !content || !sectionId) return false;
    const tabs = Array.from(nav.querySelectorAll("[data-section]"));
    const pages = Array.from(content.querySelectorAll(".dashboard-section-panel"));
    const activeTab = tabs.find(tab => tab.dataset.section === sectionId);
    const activePage = pages.find(page => page.id === "dashboard-section-" + sectionId);
    if (!activeTab || !activePage) return false;

    tabs.forEach(tab => {
      const active = tab === activeTab;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.setAttribute("tabindex", active ? "0" : "-1");
    });
    pages.forEach(page => {
      const active = page === activePage;
      page.hidden = !active;
      page.setAttribute("aria-hidden", active ? "false" : "true");
      page.classList.toggle("is-active", active);
    });
    return true;
  }

  function resolveHistorySection(state, sectionIds, defaultSection) {
    const allowed = Array.isArray(sectionIds) ? sectionIds : [];
    const fallback = typeof defaultSection === "string" && allowed.includes(defaultSection)
      ? defaultSection : (allowed[0] || "overview");
    const requested = state && state.dashboardSection;
    return typeof requested === "string" && allowed.includes(requested) ? requested : fallback;
  }

  function initialize(nav, content, initialSection) {
    if (!nav || !content) return false;
    nav.setAttribute("role", "tablist");
    const desktop = typeof window !== "undefined" && typeof window.matchMedia === "function"
      && window.matchMedia("(min-width: 900px)").matches;
    nav.setAttribute("aria-orientation", desktop ? "vertical" : "horizontal");
    if (!nav.getAttribute("aria-label")) nav.setAttribute("aria-label", "Navigasi utama aplikasi");
    const pages = Array.from(content.querySelectorAll(".dashboard-section-panel"));
    Array.from(nav.querySelectorAll("[data-section]")).forEach(tab => {
      const sectionId = tab.dataset.section;
      const page = pages.find(item => item.id === "dashboard-section-" + sectionId);
      tab.setAttribute("role", "tab");
      if (!tab.id) tab.id = "dashboard-tab-" + sectionId;
      if (page) {
        tab.setAttribute("aria-controls", page.id);
        page.setAttribute("role", "tabpanel");
        page.setAttribute("aria-labelledby", tab.id);
      }
    });
    return select(nav, content, initialSection || "overview");
  }

  function bindKeyboard(nav) {
    if (!nav || nav.dataset.dashboardKeyboardBound === "true") return;
    nav.addEventListener("keydown", event => {
      const current = event.target && typeof event.target.closest === "function"
        ? event.target.closest("[data-section]")
        : null;
      if (!current || !nav.contains(current)) return;

      const tabs = Array.from(nav.querySelectorAll("[data-section]"));
      const index = tabs.indexOf(current);
      if (index < 0 || !tabs.length) return;

      let nextIndex = index;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      else return;

      event.preventDefault();
      const next = tabs[nextIndex];
      if (next && typeof next.focus === "function") next.focus();
      if (next && typeof next.click === "function") next.click();
    });
    nav.dataset.dashboardKeyboardBound = "true";
  }

  return { select, initialize, bindKeyboard, resolveHistorySection };
});
