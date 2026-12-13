const test = require("node:test");
const assert = require("node:assert/strict");
const navigation = require("../dashboard-navigation-core.js");

function makeClassList() {
  const names = new Set();
  return {
    add(name) { names.add(name); },
    remove(name) { names.delete(name); },
    toggle(name, force) {
      const enabled = force === undefined ? !names.has(name) : Boolean(force);
      if (enabled) names.add(name); else names.delete(name);
      return enabled;
    },
    contains(name) { return names.has(name); }
  };
}

function fixture() {
  const sectionIds = ["overview", "psych-tests", "documentation", "worksheets", "adult-record", "telecounseling"];
  const tabs = sectionIds.map(id => {
    const attrs = new Map();
    return {
      id: "",
      dataset: { section: id },
      attrs,
      classList: makeClassList(),
      setAttribute(name, value) { attrs.set(name, String(value)); },
      getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; },
      focusCount: 0,
      clickCount: 0,
      focus() { this.focusCount++; },
      click() { this.clickCount++; }
    };
  });
  const pages = sectionIds.map((id, index) => {
    const attrs = new Map();
    return {
      id: "dashboard-section-" + id,
      hidden: index !== 0,
      attrs,
      classList: makeClassList(),
      setAttribute(name, value) { attrs.set(name, String(value)); },
      getAttribute(name) { return attrs.has(name) ? attrs.get(name) : null; }
    };
  });
  const handlers = {};
  const nav = {
    dataset: {},
    attrs: new Map(),
    setAttribute(name, value) { this.attrs.set(name, String(value)); },
    getAttribute(name) { return this.attrs.get(name) || null; },
    querySelectorAll(selector) { return selector === "[data-section]" ? tabs : []; },
    contains(node) { return tabs.includes(node); },
    addEventListener(name, handler) { handlers[name] = handler; }
  };
  const content = {
    querySelectorAll(selector) { return selector === ".dashboard-section-panel" ? pages : []; }
  };
  return { nav, content, tabs, pages, handlers };
}

test("initialization and each of the six menu selections show exactly one matching panel", () => {
  const { nav, content, tabs, pages } = fixture();
  assert.equal(navigation.initialize(nav, content, "overview"), true);
  assert.equal(nav.getAttribute("role"), "tablist");
  assert.equal(nav.getAttribute("aria-orientation"), "horizontal");
  assert.equal(tabs[0].getAttribute("role"), "tab");
  assert.equal(tabs[0].getAttribute("tabindex"), "0");
  assert.equal(tabs[1].getAttribute("tabindex"), "-1");
  assert.equal(tabs[0].getAttribute("aria-controls"), "dashboard-section-overview");
  assert.equal(pages[0].getAttribute("role"), "tabpanel");
  assert.equal(pages[0].getAttribute("aria-labelledby"), tabs[0].id);

  for (const sectionId of ["overview", "psych-tests", "documentation", "worksheets", "adult-record", "telecounseling"]) {
    assert.equal(navigation.select(nav, content, sectionId), true, sectionId);
    const visible = pages.filter(page => !page.hidden);
    assert.equal(visible.length, 1, "Exactly one workspace must be visible after selecting " + sectionId);
    assert.equal(visible[0].id, "dashboard-section-" + sectionId);
    assert.equal(visible[0].getAttribute("aria-hidden"), "false");
    assert.equal(tabs.find(tab => tab.dataset.section === sectionId).getAttribute("aria-selected"), "true");
    assert.equal(tabs.filter(tab => tab.getAttribute("aria-selected") === "true").length, 1);
    assert.equal(pages.filter(page => page.classList.contains("is-active")).length, 1);
  }
});

test("browser history restores the selected menu and defaults an empty entry to Ringkasan", () => {
  const allowed = ["overview", "psych-tests", "documentation", "worksheets", "adult-record", "telecounseling"];
  assert.equal(navigation.resolveHistorySection({ dashboardSection: "worksheets" }, allowed, "overview"), "worksheets");
  assert.equal(navigation.resolveHistorySection(null, allowed, "overview"), "overview");
  assert.equal(navigation.resolveHistorySection({ dashboardSection: "not-a-menu" }, allowed, "overview"), "overview");
  assert.equal(navigation.resolveHistorySection({}, ["adult-record"], "overview"), "adult-record");
});

test("unknown menu IDs fail closed without changing the currently visible workspace", () => {
  const { nav, content, pages } = fixture();
  navigation.initialize(nav, content, "overview");
  assert.equal(navigation.select(nav, content, "missing-menu"), false);
  assert.deepEqual(pages.filter(page => !page.hidden).map(page => page.id), ["dashboard-section-overview"]);
});

test("keyboard navigation supports arrow keys, Home and End", () => {
  const { nav, content, tabs, handlers } = fixture();
  navigation.initialize(nav, content, "overview");
  navigation.bindKeyboard(nav);
  assert.equal(typeof handlers.keydown, "function");

  function press(tab, key) {
    let prevented = false;
    handlers.keydown({
      key,
      target: { closest: selector => selector === "[data-section]" ? tab : null },
      preventDefault() { prevented = true; }
    });
    return prevented;
  }

  assert.equal(press(tabs[0], "ArrowRight"), true);
  assert.equal(tabs[1].focusCount, 1);
  assert.equal(tabs[1].clickCount, 1);
  assert.equal(press(tabs[1], "ArrowDown"), true);
  assert.equal(tabs[2].focusCount, 1);
  assert.equal(press(tabs[2], "Home"), true);
  assert.equal(tabs[0].focusCount, 1);
  assert.equal(press(tabs[0], "End"), true);
  assert.equal(tabs[5].focusCount, 1);
  assert.equal(press(tabs[0], "Escape"), false);
});
