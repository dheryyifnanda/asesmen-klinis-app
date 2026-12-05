(() => {
  const initDashboardLayout = () => {
    const panel = document.getElementById('clinician-report-panel');
    const main = document.getElementById('clinician-main-content');
    if (!panel || !main || panel.dataset.sectioned === 'true') return;
    const original = Array.from(main.children);
    if (original.length < 6) return;

    const [sessionTools, documentation, reportHeader, alerts, scores, recommendations] = original;
    const adultCard = panel.querySelector(':scope > .glass-panel');
    const adultRecord = document.getElementById('adult-record-panel');

    const style = document.createElement('style');
    style.textContent = `
      #clinician-report-panel { gap: 1.25rem; }
      .dashboard-section-nav { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:.55rem; padding:.55rem; background:#F1F5F9; border:1px solid #E2E8F0; border-radius:1rem; }
      .dashboard-section-tab { display:flex; align-items:center; justify-content:center; gap:.45rem; min-height:2.8rem; padding:.65rem .75rem; border-radius:.75rem; color:#475569; font-size:.78rem; font-weight:700; transition:all .18s ease; }
      .dashboard-section-tab:hover { background:#fff; color:#142B4A; }
      .dashboard-section-tab[aria-selected="true"] { background:#142B4A; color:#fff; box-shadow:0 4px 10px rgba(20,43,74,.12); }
      .dashboard-section-panel { display:none; min-width:0; }
      .dashboard-section-panel.is-active { display:block; animation:dashboardFadeIn .18s ease-out; }
      .dashboard-section-panel > * + * { margin-top:1rem; }
      .dashboard-section-heading { margin:0 0 .85rem; }
      @keyframes dashboardFadeIn { from { opacity:.5; transform:translateY(4px); } to { opacity:1; transform:translateY(0); } }
      @media(max-width:640px) {
        .dashboard-section-nav { grid-template-columns:repeat(2,minmax(0,1fr)); }
        .dashboard-section-tab { justify-content:flex-start; font-size:.75rem; }
      }
    `;
    document.head.appendChild(style);

    const nav = document.createElement('nav');
    nav.className = 'dashboard-section-nav no-print';
    nav.setAttribute('aria-label', 'Bagian dashboard konselor');

    const sections = [
      { id:'overview', label:'Ringkasan', icon:'▦', nodes:[reportHeader, alerts, scores, recommendations] },
      { id:'clients', label:'Klien & Sesi', icon:'♙', nodes:[sessionTools] },
      { id:'documentation', label:'Dokumentasi', icon:'▤', nodes:[documentation] },
      { id:'adult-record', label:'Rekam Klinis', icon:'＋', nodes:[adultCard, adultRecord].filter(Boolean) }
    ];

    const content = document.createElement('div');
    content.className = 'dashboard-section-content';
    sections.forEach((section, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'dashboard-section-tab';
      button.dataset.section = section.id;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', index === 0 ? 'true' : 'false');
      button.innerHTML = '<span aria-hidden="true">' + section.icon + '</span><span>' + section.label + '</span>';
      nav.appendChild(button);

      const page = document.createElement('section');
      page.className = 'dashboard-section-panel' + (index === 0 ? ' is-active' : '');
      page.id = 'dashboard-section-' + section.id;
      page.setAttribute('role', 'tabpanel');
      section.nodes.forEach(node => { if (node) page.appendChild(node); });
      content.appendChild(page);
    });

    main.replaceChildren(nav, content);
    nav.addEventListener('click', event => {
      const button = event.target.closest('[data-section]');
      if (!button) return;
      const selected = button.dataset.section;
      nav.querySelectorAll('[data-section]').forEach(tab => {
        tab.setAttribute('aria-selected', tab === button ? 'true' : 'false');
      });
      content.querySelectorAll('.dashboard-section-panel').forEach(page => {
        page.classList.toggle('is-active', page.id === 'dashboard-section-' + selected);
      });
      if (selected === 'adult-record' && adultRecord && !adultRecord.classList.contains('hidden')) {
        adultRecord.scrollIntoView({ block:'nearest', behavior:'smooth' });
      }
    });
    panel.dataset.sectioned = 'true';
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboardLayout, { once:true });
  } else {
    initDashboardLayout();
  }
})();