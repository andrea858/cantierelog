/* ==========================================================================
   CantiereLog — Main SPA Controller
   ========================================================================== */
(function () {
  const u = window.CL.utils;
  const db = window.CL.db;
  const cam = window.CL.camera;
  const ann = window.CL.annotator;
  const sig = window.CL.signature;
  const prt = window.CL.print;

  const state = {
    view: 'verbali', // verbali | cantieri | archivio | verbale-detail | print-preview
    detailTab: 'note', // note | foto | dati | firme
    cantieri: [],
    verbali: [],
    activeVerbaleId: null,
    activeFotos: [],
    fotoThumbsByVerbale: {}, // verbaleId -> { count, thumbs[] }
    search: '',
    filterCantiere: '',
    filterStato: '',
    attachGps: false,
    pendingPhotoVerbaleId: null,
    pendingPhotoNoteId: null,
    speechRec: null,
    isListening: false
  };

  /* ---------------- Icons ---------------- */
  const ICONS = {
    back: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,
    plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    camera: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>`,
    upload: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>`,
    search: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    print: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>`,
    share: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>`,
    note: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>`,
    mic: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
    pin: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>`,
    edit: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    download: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
    building: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-4h6v4"/></svg>`,
    pen: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/></svg>`,
    mail: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>`
  };

  /* ---------------- Data Loading ---------------- */
  async function reloadData() {
    const [cantieri, verbali, allFotos] = await Promise.all([
      db.getAll('cantieri'),
      db.getAll('verbali'),
      db.getAll('foto')
    ]);
    state.cantieri = cantieri.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    state.verbali = verbali.sort((a, b) => {
      const da = a.data || '';
      const db_ = b.data || '';
      if (db_ !== da) return db_.localeCompare(da);
      return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
    });

    const map = {};
    allFotos.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
    for (const f of allFotos) {
      if (!map[f.verbaleId]) map[f.verbaleId] = { count: 0, thumbs: [] };
      map[f.verbaleId].count++;
      if (map[f.verbaleId].thumbs.length < 4) map[f.verbaleId].thumbs.push(f.thumbUrl || f.dataUrl);
    }
    state.fotoThumbsByVerbale = map;

    if (state.activeVerbaleId) {
      state.activeFotos = await db.getFotoByVerbale(state.activeVerbaleId);
    }

    updateNavBadges();
  }

  function updateNavBadges() {
    const cv = document.getElementById('side-count-verbali');
    const cc = document.getElementById('side-count-cantieri');
    if (cv) cv.textContent = state.verbali.length;
    if (cc) cc.textContent = state.cantieri.length;

    const activeNav = state.view === 'verbale-detail' || state.view === 'print-preview' ? 'verbali' : state.view;
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.dataset.nav === activeNav);
    });
  }

  function getCantiereById(id) {
    return state.cantieri.find((c) => c.id === id) || null;
  }

  function getActiveVerbale() {
    return state.verbali.find((v) => v.id === state.activeVerbaleId) || null;
  }

  async function saveVerbale(verbale) {
    verbale.updatedAt = Date.now();
    await db.put('verbali', verbale);
    const idx = state.verbali.findIndex((v) => v.id === verbale.id);
    if (idx >= 0) state.verbali[idx] = verbale;
    else state.verbali.unshift(verbale);
    updateNavBadges();
  }

  /* ---------------- Navigation ---------------- */
  async function navigate(view, opts = {}) {
    stopSpeechIfRunning();
    state.view = view;
    if (opts.verbaleId !== undefined) {
      state.activeVerbaleId = opts.verbaleId;
      state.activeFotos = opts.verbaleId ? await db.getFotoByVerbale(opts.verbaleId) : [];
    }
    if (opts.tab) state.detailTab = opts.tab;
    updateNavBadges();
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  /* ---------------- Topbar Rendering ---------------- */
  function renderTopbar() {
    const tb = document.getElementById('topbar');
    if (state.view === 'verbali') {
      tb.innerHTML = `
        <div class="topbar-left">
          <div class="mobile-brand-dot" aria-hidden="true">${ICONS.camera}</div>
          <div>
            <h1 class="topbar-title">Verbali di cantiere</h1>
            <div class="topbar-sub">Sopralluoghi, foto e note sul campo</div>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-primary btn-sm" id="tb-new-verbale" type="button">${ICONS.plus} Nuovo</button>
        </div>
      `;
      tb.querySelector('#tb-new-verbale').addEventListener('click', () => openNewVerbaleModal());
    } else if (state.view === 'cantieri') {
      tb.innerHTML = `
        <div class="topbar-left">
          <div class="mobile-brand-dot" aria-hidden="true">${ICONS.building}</div>
          <div>
            <h1 class="topbar-title">Cantieri</h1>
            <div class="topbar-sub">${state.cantieri.length} cantieri registrati</div>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-primary btn-sm" id="tb-new-cantiere" type="button">${ICONS.plus} Nuovo</button>
        </div>
      `;
      tb.querySelector('#tb-new-cantiere').addEventListener('click', () => openCantiereModal());
    } else if (state.view === 'archivio') {
      tb.innerHTML = `
        <div class="topbar-left">
          <div>
            <h1 class="topbar-title">Archivio &amp; Backup</h1>
            <div class="topbar-sub">Gestione dati locali ed esportazione JSON</div>
          </div>
        </div>
      `;
    } else if (state.view === 'verbale-detail') {
      const v = getActiveVerbale();
      const c = v ? getCantiereById(v.cantiereId) : null;
      tb.innerHTML = `
        <div class="topbar-left">
          <button class="icon-btn" id="tb-back" type="button" aria-label="Torna ai verbali">${ICONS.back}</button>
          <div style="min-width:0;">
            <h1 class="topbar-title">${u.esc(v ? v.numero : 'Verbale')}</h1>
            <div class="topbar-sub">${u.esc(c ? c.nome : 'Cantiere non assegnato')}</div>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-sm" id="tb-share" type="button" title="Condividi riepilogo">${ICONS.share}</button>
          <button class="btn btn-dark btn-sm" id="tb-print" type="button">${ICONS.print} <span>PDF</span></button>
        </div>
      `;
      tb.querySelector('#tb-back').addEventListener('click', () => navigate('verbali'));
      tb.querySelector('#tb-print').addEventListener('click', () => navigate('print-preview'));
      tb.querySelector('#tb-share').addEventListener('click', () => {
        if (v) prt.shareVerbaleSummary(v, c, state.activeFotos);
      });
    } else if (state.view === 'print-preview') {
      const v = getActiveVerbale();
      tb.innerHTML = `
        <div class="topbar-left">
          <button class="icon-btn" id="tb-back-detail" type="button" aria-label="Torna al verbale">${ICONS.back}</button>
          <div>
            <h1 class="topbar-title">Anteprima Stampa / PDF</h1>
            <div class="topbar-sub">${u.esc(v ? v.numero : '')} · Formato A4</div>
          </div>
        </div>
        <div class="topbar-actions">
          <button class="btn btn-primary btn-sm" id="tb-do-print" type="button">${ICONS.print} Stampa / PDF</button>
        </div>
      `;
      tb.querySelector('#tb-back-detail').addEventListener('click', () => navigate('verbale-detail'));
      tb.querySelector('#tb-do-print').addEventListener('click', () => window.print());
    }
  }

  /* ---------------- Render Dispatcher ---------------- */
  function render() {
    renderTopbar();
    const root = document.getElementById('app-view');
    if (state.view === 'verbali') renderVerbaliView(root);
    else if (state.view === 'cantieri') renderCantieriView(root);
    else if (state.view === 'archivio') renderArchivioView(root);
    else if (state.view === 'verbale-detail') renderVerbaleDetailView(root);
    else if (state.view === 'print-preview') renderPrintPreviewView(root);
  }

  /* ---------------- View: Verbali List ---------------- */
  function renderVerbaliView(root) {
    const totalFotos = Object.values(state.fotoThumbsByVerbale).reduce((s, x) => s + x.count, 0);
    const totalNotes = state.verbali.reduce((s, v) => s + (v.note ? v.note.length : 0), 0);
    const openCount = state.verbali.filter((v) => v.stato === 'bozza' || v.stato === 'in_corso').length;

    const q = state.search.trim().toLowerCase();
    const filtered = state.verbali.filter((v) => {
      if (state.filterCantiere && v.cantiereId !== state.filterCantiere) return false;
      if (state.filterStato && v.stato !== state.filterStato) return false;
      if (q) {
        const c = getCantiereById(v.cantiereId);
        const hay = [
          v.numero,
          v.titolo,
          c ? c.nome : '',
          c ? c.indirizzo : '',
          (v.note || []).map((n) => n.testo).join(' ')
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    root.innerHTML = `
      <div class="stats-row">
        <div class="stat-card accent">
          <div class="stat-label">Aperti</div>
          <div class="stat-value">${openCount}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Verbali</div>
          <div class="stat-value">${state.verbali.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Foto</div>
          <div class="stat-value">${totalFotos}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Note</div>
          <div class="stat-value">${totalNotes}</div>
        </div>
      </div>

      <div class="quick-bar">
        <button class="btn btn-primary btn-lg" id="home-new-verbale" type="button">${ICONS.plus} Nuovo Verbale</button>
        <button class="btn btn-dark btn-lg" id="home-quick-photo" type="button">${ICONS.camera} Scatta e Allega Foto</button>
      </div>

      <div class="filters-bar">
        <div class="search-wrap">
          ${ICONS.search}
          <input class="search-input" id="f-search" type="search" placeholder="Cerca per numero, titolo, cantiere o testo nota..." value="${u.esc(state.search)}">
        </div>
        <div class="filter-selects">
          <select id="f-cantiere" aria-label="Filtra per cantiere">
            <option value="">Tutti i cantieri</option>
            ${state.cantieri.map((c) => `<option value="${u.esc(c.id)}" ${state.filterCantiere === c.id ? 'selected' : ''}>${u.esc(c.nome)}</option>`).join('')}
          </select>
          <select id="f-stato" aria-label="Filtra per stato">
            <option value="">Tutti gli stati</option>
            ${Object.entries(u.STATUS_LABELS).map(([k, lbl]) => `<option value="${k}" ${state.filterStato === k ? 'selected' : ''}>${lbl}</option>`).join('')}
          </select>
        </div>
      </div>

      ${
        filtered.length === 0
          ? `
            <div class="empty-state">
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
              <h3>${state.verbali.length === 0 ? 'Nessun verbale presente' : 'Nessun risultato per i filtri scelti'}</h3>
              <p>${state.verbali.length === 0 ? 'Crea il tuo primo verbale di sopralluogo per iniziare ad allegare foto e inserire note di cantiere.' : 'Prova a modificare la ricerca o a rimuovere i filtri.'}</p>
              <button class="btn btn-primary" id="empty-new-verbale" type="button">${ICONS.plus} Crea Verbale</button>
            </div>
          `
          : `
            <div class="verbali-grid">
              ${filtered.map((v) => {
                const c = getCantiereById(v.cantiereId);
                const info = state.fotoThumbsByVerbale[v.id] || { count: 0, thumbs: [] };
                const urgentCount = (v.note || []).filter((n) => n.priorita === 'alta').length;
                return `
                  <article class="verbale-card status-${u.esc(v.stato || 'bozza')}" data-open-verbale="${u.esc(v.id)}" tabindex="0" role="button">
                    <div class="vc-top">
                      <div style="min-width:0;">
                        <span class="vc-num">${u.esc(v.numero || '—')}</span>
                        ${v.isDemo ? `<span class="badge badge-demo" style="margin-left:4px;">Esempio</span>` : ''}
                        <h3 class="vc-title">${u.esc(v.titolo || 'Verbale senza titolo')}</h3>
                        <div class="vc-cantiere">${ICONS.building} <span>${u.esc(c ? c.nome : 'Cantiere non assegnato')}</span></div>
                      </div>
                      <span class="badge badge-${u.esc(v.stato || 'bozza')}">${u.esc(u.STATUS_LABELS[v.stato] || v.stato)}</span>
                    </div>

                    ${
                      info.thumbs.length > 0
                        ? `
                          <div class="vc-thumbs">
                            ${info.thumbs.slice(0, 3).map((t) => `<img class="vc-thumb" src="${t}" alt="Anteprima foto">`).join('')}
                            ${info.count > 3 ? `<div class="vc-thumb-more">+${info.count - 3}</div>` : ''}
                          </div>
                        `
                        : ''
                    }

                    <div class="vc-meta">
                      <span class="vc-meta-item">${u.esc(u.formatDateIT(v.data))} ${u.esc(v.ora || '')}</span>
                      <span class="vc-meta-item">${ICONS.note} ${(v.note || []).length} note</span>
                      <span class="vc-meta-item">${ICONS.camera} ${info.count} foto</span>
                      ${urgentCount > 0 ? `<span class="badge badge-prio-alta" style="margin-left:auto;">${urgentCount} urgenti</span>` : ''}
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `
      }
    `;

    root.querySelector('#home-new-verbale').addEventListener('click', () => openNewVerbaleModal());
    root.querySelector('#home-quick-photo').addEventListener('click', () => handleQuickPhotoAction());
    const emptyBtn = root.querySelector('#empty-new-verbale');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openNewVerbaleModal());

    const searchInput = root.querySelector('#f-search');
    searchInput.addEventListener('input', (e) => {
      state.search = e.target.value;
      const pos = e.target.selectionStart;
      renderVerbaliView(root);
      const next = root.querySelector('#f-search');
      if (next) {
        next.focus();
        next.setSelectionRange(pos, pos);
      }
    });
    root.querySelector('#f-cantiere').addEventListener('change', (e) => {
      state.filterCantiere = e.target.value;
      renderVerbaliView(root);
    });
    root.querySelector('#f-stato').addEventListener('change', (e) => {
      state.filterStato = e.target.value;
      renderVerbaliView(root);
    });

    root.querySelectorAll('[data-open-verbale]').forEach((card) => {
      const open = () => navigate('verbale-detail', { verbaleId: card.dataset.openVerbale, tab: 'note' });
      card.addEventListener('click', open);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      });
    });
  }

  /* ---------------- View: Verbale Detail / Editor ---------------- */
  function renderVerbaleDetailView(root) {
    const v = getActiveVerbale();
    if (!v) {
      navigate('verbali');
      return;
    }
    const c = getCantiereById(v.cantiereId);
    const fotosCount = state.activeFotos.length;
    const notesCount = (v.note || []).length;
    const signedCount = (v.firmaDL ? 1 : 0) + (v.firmaImpresa ? 1 : 0);

    root.innerHTML = `
      <div class="card detail-header-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
          <div style="min-width:0; flex:1;">
            <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap; margin-bottom:4px;">
              <span class="vc-num">${u.esc(v.numero)}</span>
              <span class="badge badge-${u.esc(v.stato)}">${u.esc(u.STATUS_LABELS[v.stato] || v.stato)}</span>
              <span class="badge badge-cat">${u.esc(u.TIPO_LABELS[v.tipo] || 'Sopralluogo')}</span>
              ${v.isDemo ? `<span class="badge badge-demo">Esempio</span>` : ''}
            </div>
            <h2 style="margin:2px 0 4px; font-size:19px; font-weight:800; letter-spacing:-0.02em;">${u.esc(v.titolo)}</h2>
            <div style="font-size:13.5px; color:var(--ink-secondary); display:flex; flex-wrap:wrap; gap:6px 14px;">
              <span>${ICONS.building} ${u.esc(c ? c.nome : 'Non assegnato')}</span>
              <span>${u.esc(u.formatDateIT(v.data))} ${u.esc(v.ora || '')}</span>
            </div>
          </div>
          <div style="display:flex; gap:7px; flex-wrap:wrap;">
            <button class="btn btn-primary btn-sm" id="vd-quick-cam" type="button">${ICONS.camera} Scatta Foto</button>
            <button class="btn btn-sm" id="vd-quick-gallery" type="button">${ICONS.upload} Allega</button>
          </div>
        </div>
      </div>

      <div class="detail-tabs" role="tablist">
        <button class="dtab ${state.detailTab === 'note' ? 'active' : ''}" data-tab="note" type="button" role="tab">
          ${ICONS.note} Note <span class="count">${notesCount}</span>
        </button>
        <button class="dtab ${state.detailTab === 'foto' ? 'active' : ''}" data-tab="foto" type="button" role="tab">
          ${ICONS.camera} Foto <span class="count">${fotosCount}</span>
        </button>
        <button class="dtab ${state.detailTab === 'dati' ? 'active' : ''}" data-tab="dati" type="button" role="tab">
          Dati Verbale
        </button>
        <button class="dtab ${state.detailTab === 'firme' ? 'active' : ''}" data-tab="firme" type="button" role="tab">
          Firme <span class="count">${signedCount}/2</span>
        </button>
      </div>

      <div id="detail-tab-panel"></div>
    `;

    root.querySelector('#vd-quick-cam').addEventListener('click', () => launchCameraForVerbale(v.id, null));
    root.querySelector('#vd-quick-gallery').addEventListener('click', () => launchGalleryForVerbale(v.id, null));

    root.querySelectorAll('.dtab').forEach((btn) => {
      btn.addEventListener('click', () => {
        stopSpeechIfRunning();
        state.detailTab = btn.dataset.tab;
        renderVerbaleDetailView(root);
      });
    });

    const panel = root.querySelector('#detail-tab-panel');
    if (state.detailTab === 'note') renderDetailNotesTab(panel, v);
    else if (state.detailTab === 'foto') renderDetailPhotosTab(panel, v);
    else if (state.detailTab === 'dati') renderDetailDataTab(panel, v);
    else if (state.detailTab === 'firme') renderDetailSignaturesTab(panel, v, c);
  }

  /* ---- Tab: Note ---- */
  function renderDetailNotesTab(panel, v) {
    const hasSpeech = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
    const notes = v.note || [];

    panel.innerHTML = `
      <div class="note-composer">
        <textarea id="nc-text" placeholder="Scrivi una nota, un rilievo o una prescrizione di cantiere... (es. Manca parapetto lato nord, verificare getto solaio)"></textarea>
        <div class="note-composer-controls">
          <div class="note-composer-left">
            <select id="nc-cat" aria-label="Categoria nota">
              ${u.NOTE_CATEGORIES.map((cat) => `<option value="${u.esc(cat)}">${u.esc(cat)}</option>`).join('')}
            </select>
            <select id="nc-prio" aria-label="Priorità nota">
              <option value="bassa">Priorità: Bassa</option>
              <option value="media" selected>Priorità: Media</option>
              <option value="alta">Priorità: Alta / Urgente</option>
            </select>
            ${hasSpeech ? `<button type="button" class="btn btn-sm btn-mic" id="nc-mic" title="Detta nota a voce">${ICONS.mic} <span>Detta</span></button>` : ''}
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="nc-add">${ICONS.plus} Aggiungi nota</button>
        </div>
      </div>

      ${
        notes.length === 0
          ? `
            <div class="empty-state">
              <h3>Nessuna nota inserita</h3>
              <p>Aggiungi osservazioni, non conformità o avanzamento lavori usando il riquadro sopra${hasSpeech ? ' (anche con dettatura vocale!)' : ''}.</p>
            </div>
          `
          : `
            <div class="notes-list">
              ${notes.map((n, idx) => {
                const linkedFotos = state.activeFotos
                  .map((f, fi) => ({ f, num: fi + 1 }))
                  .filter((x) => x.f.noteId === n.id);
                return `
                  <article class="note-card prio-${u.esc(n.priorita || 'media')}">
                    <div class="note-head">
                      <div class="note-badges">
                        <span class="vc-num" style="margin:0;">#${idx + 1}</span>
                        <span class="badge badge-cat">${u.esc(n.categoria || 'Osservazione')}</span>
                        <span class="badge badge-prio-${u.esc(n.priorita || 'media')}">${n.priorita === 'alta' ? 'Urgente' : n.priorita === 'bassa' ? 'Bassa' : 'Media'}</span>
                      </div>
                      <span class="note-time">${u.esc(u.formatDateTimeIT(n.createdAt))}</span>
                    </div>
                    <div class="note-text">${u.esc(n.testo)}</div>
                    ${
                      linkedFotos.length > 0
                        ? `
                          <div class="note-linked-photos">
                            ${linkedFotos.map(({ f, num }) => `
                              <div class="note-mini-photo" data-view-photo="${u.esc(f.id)}" title="${u.esc(f.didascalia || 'Foto ' + num)}">
                                <img src="${f.thumbUrl || f.dataUrl}" alt="Foto ${num}">
                                <span>F${num}</span>
                              </div>
                            `).join('')}
                          </div>
                        `
                        : ''
                    }
                    <div class="note-actions">
                      <button type="button" class="btn btn-sm" data-cam-for-note="${u.esc(n.id)}">${ICONS.camera} Foto</button>
                      <button type="button" class="btn btn-sm" data-edit-note="${u.esc(n.id)}">${ICONS.edit} Modifica</button>
                      <button type="button" class="btn btn-sm btn-ghost" data-del-note="${u.esc(n.id)}" style="margin-left:auto; color:var(--danger);" aria-label="Elimina nota">${ICONS.trash}</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `
      }
    `;

    const textarea = panel.querySelector('#nc-text');
    const addNote = async () => {
      const text = textarea.value.trim();
      if (!text) {
        u.toast('Scrivi il testo della nota prima di aggiungere.', 'err');
        textarea.focus();
        return;
      }
      v.note = v.note || [];
      v.note.push({
        id: u.uid('nota'),
        categoria: panel.querySelector('#nc-cat').value,
        priorita: panel.querySelector('#nc-prio').value,
        testo: text,
        createdAt: Date.now()
      });
      if (v.stato === 'bozza') v.stato = 'in_corso';
      await saveVerbale(v);
      u.toast('Nota aggiunta al verbale', 'ok', 1800);
      renderVerbaleDetailView(document.getElementById('app-view'));
    };

    panel.querySelector('#nc-add').addEventListener('click', addNote);
    textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        addNote();
      }
    });

    const micBtn = panel.querySelector('#nc-mic');
    if (micBtn) {
      micBtn.addEventListener('click', () => toggleSpeechDictation(textarea, micBtn));
    }

    panel.querySelectorAll('[data-cam-for-note]').forEach((btn) => {
      btn.addEventListener('click', () => launchCameraForVerbale(v.id, btn.dataset.camForNote));
    });

    panel.querySelectorAll('[data-edit-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const note = (v.note || []).find((x) => x.id === btn.dataset.editNote);
        if (note) openEditNoteModal(v, note);
      });
    });

    panel.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Eliminare questa nota dal verbale? (Le eventuali foto resteranno allegate come generiche.)')) return;
        const nid = btn.dataset.delNote;
        v.note = (v.note || []).filter((x) => x.id !== nid);
        for (const f of state.activeFotos) {
          if (f.noteId === nid) {
            f.noteId = null;
            await db.put('foto', f);
          }
        }
        await saveVerbale(v);
        u.toast('Nota eliminata');
        renderVerbaleDetailView(document.getElementById('app-view'));
      });
    });

    panel.querySelectorAll('[data-view-photo]').forEach((el) => {
      el.addEventListener('click', () => {
        const idx = state.activeFotos.findIndex((f) => f.id === el.dataset.viewPhoto);
        if (idx >= 0) openLightboxModal(state.activeFotos[idx], idx + 1, v);
      });
    });
  }

  /* ---- Tab: Foto ---- */
  function renderDetailPhotosTab(panel, v) {
    const notes = v.note || [];
    panel.innerHTML = `
      <div class="photo-toolbar">
        <button type="button" class="btn btn-primary" id="ph-cam-live">${ICONS.camera} Scatta Foto</button>
        <button type="button" class="btn btn-dark" id="ph-upload">${ICONS.upload} Carica Galleria</button>
      </div>

      <div class="gps-toggle-row">
        <label class="switch-label">
          <input type="checkbox" id="ph-gps-toggle" ${state.attachGps ? 'checked' : ''}>
          <span>${ICONS.pin} Allega coordinate GPS alle nuove foto</span>
        </label>
        <button type="button" class="btn btn-sm" id="ph-cam-native">Fotocamera nativa</button>
      </div>

      ${
        state.activeFotos.length === 0
          ? `
            <div class="empty-state">
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <h3>Nessuna foto allegata</h3>
              <p>Scatta direttamente con la fotocamera oppure seleziona una o più immagini dal dispositivo. Potrai disegnarci sopra frecce/cerchi e collegarle alle note.</p>
            </div>
          `
          : `
            <div class="photos-grid">
              ${state.activeFotos.map((f, idx) => `
                <article class="photo-card">
                  <div class="photo-img-wrap" data-lightbox="${u.esc(f.id)}">
                    <img src="${f.dataUrl}" alt="Foto ${idx + 1}">
                    <span class="photo-num-tag">FOTO ${idx + 1}</span>
                    ${f.annotated ? `<span class="photo-annotated-tag">Annotata</span>` : ''}
                  </div>
                  <div class="photo-body">
                    <input
                      type="text"
                      class="photo-caption-input"
                      data-caption="${u.esc(f.id)}"
                      value="${u.esc(f.didascalia || '')}"
                      placeholder="Aggiungi didascalia (es. Parete nord, crepa intonaco)"
                    >
                    <div class="photo-link-row">
                      <select data-link-note="${u.esc(f.id)}" aria-label="Collega a una nota">
                        <option value="">Allegato generale (nessuna nota)</option>
                        ${notes.map((n, ni) => `
                          <option value="${u.esc(n.id)}" ${f.noteId === n.id ? 'selected' : ''}>
                            Nota #${ni + 1}: ${u.esc((n.testo || '').slice(0, 38))}${(n.testo || '').length > 38 ? '…' : ''}
                          </option>
                        `).join('')}
                      </select>
                    </div>
                    <div class="photo-meta-line">
                      <span>${u.esc(u.formatDateTimeIT(f.createdAt))}</span>
                      <span>${u.esc(u.formatBytes(f.size))}</span>
                      ${f.gps ? `<span>GPS ${f.gps.lat}, ${f.gps.lng}</span>` : ''}
                    </div>
                    <div class="photo-actions">
                      <button type="button" class="btn btn-sm" data-annotate="${u.esc(f.id)}">${ICONS.pen} Annota</button>
                      <button type="button" class="btn btn-sm btn-danger" data-del-photo="${u.esc(f.id)}" aria-label="Elimina foto">${ICONS.trash} Elimina</button>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          `
      }
    `;

    panel.querySelector('#ph-cam-live').addEventListener('click', () => launchCameraForVerbale(v.id, null));
    panel.querySelector('#ph-upload').addEventListener('click', () => launchGalleryForVerbale(v.id, null));
    panel.querySelector('#ph-cam-native').addEventListener('click', () => {
      state.pendingPhotoVerbaleId = v.id;
      state.pendingPhotoNoteId = null;
      document.getElementById('input-camera-native').click();
    });
    panel.querySelector('#ph-gps-toggle').addEventListener('change', (e) => {
      state.attachGps = e.target.checked;
    });

    panel.querySelectorAll('[data-caption]').forEach((input) => {
      input.addEventListener('change', async () => {
        const f = state.activeFotos.find((x) => x.id === input.dataset.caption);
        if (!f) return;
        f.didascalia = input.value.trim();
        await db.put('foto', f);
        u.toast('Didascalia salvata', 'ok', 1200);
      });
    });

    panel.querySelectorAll('[data-link-note]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const f = state.activeFotos.find((x) => x.id === sel.dataset.linkNote);
        if (!f) return;
        f.noteId = sel.value || null;
        await db.put('foto', f);
        u.toast(f.noteId ? 'Foto collegata alla nota' : 'Collegamento nota rimosso', 'ok', 1400);
      });
    });

    panel.querySelectorAll('[data-lightbox]').forEach((wrap) => {
      wrap.addEventListener('click', () => {
        const idx = state.activeFotos.findIndex((x) => x.id === wrap.dataset.lightbox);
        if (idx >= 0) openLightboxModal(state.activeFotos[idx], idx + 1, v);
      });
    });

    panel.querySelectorAll('[data-annotate]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const f = state.activeFotos.find((x) => x.id === btn.dataset.annotate);
        if (f) openAnnotatorForPhoto(f);
      });
    });

    panel.querySelectorAll('[data-del-photo]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Eliminare definitivamente questa foto dal verbale?')) return;
        await db.del('foto', btn.dataset.delPhoto);
        await reloadData();
        u.toast('Foto eliminata');
        renderVerbaleDetailView(document.getElementById('app-view'));
      });
    });
  }

  /* ---- Tab: Dati Verbale ---- */
  function renderDetailDataTab(panel, v) {
    panel.innerHTML = `
      <div class="card card-pad" style="display:flex; flex-direction:column; gap:14px;">
        <div class="form-grid cols-2">
          <div class="field">
            <label for="vd-numero">Numero Verbale</label>
            <input id="vd-numero" type="text" value="${u.esc(v.numero || '')}">
          </div>
          <div class="field">
            <label for="vd-stato">Stato</label>
            <select id="vd-stato">
              ${Object.entries(u.STATUS_LABELS).map(([k, lbl]) => `<option value="${k}" ${v.stato === k ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="field">
          <label for="vd-titolo">Oggetto / Titolo Verbale</label>
          <input id="vd-titolo" type="text" value="${u.esc(v.titolo || '')}" placeholder="es. Sopralluogo armatura solaio P2">
        </div>

        <div class="form-grid cols-2">
          <div class="field">
            <label for="vd-cantiere">Cantiere</label>
            <select id="vd-cantiere">
              <option value="">— Nessun cantiere —</option>
              ${state.cantieri.map((c) => `<option value="${u.esc(c.id)}" ${v.cantiereId === c.id ? 'selected' : ''}>${u.esc(c.nome)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="vd-tipo">Tipo Verbale</label>
            <select id="vd-tipo">
              ${Object.entries(u.TIPO_LABELS).map(([k, lbl]) => `<option value="${k}" ${v.tipo === k ? 'selected' : ''}>${lbl}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="form-grid cols-3">
          <div class="field">
            <label for="vd-data">Data</label>
            <input id="vd-data" type="date" value="${u.esc(v.data || u.todayISO())}">
          </div>
          <div class="field">
            <label for="vd-ora">Ora</label>
            <input id="vd-ora" type="time" value="${u.esc(v.ora || '')}">
          </div>
          <div class="field">
            <label for="vd-temp">Temperatura</label>
            <input id="vd-temp" type="text" value="${u.esc(v.temperatura || '')}" placeholder="es. 16°C">
          </div>
        </div>

        <div class="field">
          <label>Condizioni Meteo</label>
          <div class="meteo-group">
            ${u.METEO_OPTIONS.map((m) => `
              <button type="button" class="meteo-chip ${v.meteo === m.id ? 'active' : ''}" data-meteo="${m.id}">
                <span>${m.icon}</span> ${m.label}
              </button>
            `).join('')}
          </div>
        </div>

        <div class="field">
          <label for="vd-presenti-input">Persone Presenti in Cantiere</label>
          <div class="field-row-inline">
            <input id="vd-presenti-input" type="text" placeholder="Nome e ruolo (es. Luca Bianchi — Impresa)">
            <button type="button" class="btn btn-dark" id="vd-add-presente">Aggiungi</button>
          </div>
          <div class="chips-list" id="vd-presenti-list">
            ${(v.presenti || []).map((p, i) => `
              <span class="person-chip">${u.esc(p)} <button type="button" data-rm-presente="${i}" aria-label="Rimuovi">&times;</button></span>
            `).join('')}
          </div>
        </div>

        <div class="field">
          <label for="vd-conclusioni">Conclusioni, Prescrizioni Finali e Scadenze</label>
          <textarea id="vd-conclusioni" placeholder="Riepilogo azioni richieste, scadenze, data prossimo sopralluogo...">${u.esc(v.conclusioni || '')}</textarea>
        </div>

        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; padding-top:10px; border-top:1px solid var(--border);">
          <button type="button" class="btn btn-danger btn-sm" id="vd-delete">${ICONS.trash} Elimina Verbale</button>
          <button type="button" class="btn btn-primary" id="vd-save">Salva dati verbale</button>
        </div>
      </div>
    `;

    panel.querySelectorAll('[data-meteo]').forEach((chip) => {
      chip.addEventListener('click', () => {
        v.meteo = chip.dataset.meteo;
        panel.querySelectorAll('[data-meteo]').forEach((c) => c.classList.toggle('active', c.dataset.meteo === v.meteo));
      });
    });

    const addPresente = async () => {
      const inp = panel.querySelector('#vd-presenti-input');
      const val = inp.value.trim();
      if (!val) return;
      v.presenti = v.presenti || [];
      v.presenti.push(val);
      inp.value = '';
      await saveVerbale(v);
      renderDetailDataTab(panel, v);
    };
    panel.querySelector('#vd-add-presente').addEventListener('click', addPresente);
    panel.querySelector('#vd-presenti-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addPresente();
      }
    });

    panel.querySelectorAll('[data-rm-presente]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        v.presenti.splice(Number(btn.dataset.rmPresente), 1);
        await saveVerbale(v);
        renderDetailDataTab(panel, v);
      });
    });

    panel.querySelector('#vd-save').addEventListener('click', async () => {
      v.numero = panel.querySelector('#vd-numero').value.trim() || v.numero;
      v.stato = panel.querySelector('#vd-stato').value;
      v.titolo = panel.querySelector('#vd-titolo').value.trim() || 'Verbale di sopralluogo';
      v.cantiereId = panel.querySelector('#vd-cantiere').value || '';
      v.tipo = panel.querySelector('#vd-tipo').value;
      v.data = panel.querySelector('#vd-data').value || u.todayISO();
      v.ora = panel.querySelector('#vd-ora').value || '';
      v.temperatura = panel.querySelector('#vd-temp').value.trim();
      v.conclusioni = panel.querySelector('#vd-conclusioni').value.trim();
      v.isDemo = false;
      await saveVerbale(v);
      u.toast('Dati del verbale salvati', 'ok');
      renderVerbaleDetailView(document.getElementById('app-view'));
    });

    panel.querySelector('#vd-delete').addEventListener('click', async () => {
      if (!window.confirm(`Eliminare il verbale ${v.numero} e tutte le ${state.activeFotos.length} foto allegate?`)) return;
      await db.deleteVerbaleCascade(v.id);
      await reloadData();
      u.toast('Verbale eliminato');
      navigate('verbali');
    });
  }

  /* ---- Tab: Firme & Chiusura ---- */
  function renderDetailSignaturesTab(panel, v, c) {
    panel.innerHTML = `
      <div class="signatures-grid">
        <div class="sig-box">
          <div style="font-weight:800; font-size:14.5px;">Direttore Lavori / Tecnico</div>
          <div class="sig-preview" id="sig-open-dl">
            ${v.firmaDL ? `<img src="${v.firmaDL.dataUrl}" alt="Firma DL">` : `<span class="sig-placeholder">Tocca per apporre firma</span>`}
          </div>
          <div style="font-size:12.5px; color:var(--ink-secondary); min-height:18px;">
            ${v.firmaDL ? `${u.esc(v.firmaDL.nome)} · ${u.esc(u.formatDateTimeIT(v.firmaDL.signedAt))}` : 'Non ancora firmato'}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-sign-dl">${v.firmaDL ? 'Rifirma' : 'Firma ora'}</button>
            ${v.firmaDL ? `<button type="button" class="btn btn-sm btn-ghost" id="btn-clear-dl" style="color:var(--danger);">Rimuovi</button>` : ''}
          </div>
        </div>

        <div class="sig-box">
          <div style="font-weight:800; font-size:14.5px;">Impresa / Referente Cantiere</div>
          <div class="sig-preview" id="sig-open-imp">
            ${v.firmaImpresa ? `<img src="${v.firmaImpresa.dataUrl}" alt="Firma Impresa">` : `<span class="sig-placeholder">Tocca per apporre firma</span>`}
          </div>
          <div style="font-size:12.5px; color:var(--ink-secondary); min-height:18px;">
            ${v.firmaImpresa ? `${u.esc(v.firmaImpresa.nome)} · ${u.esc(u.formatDateTimeIT(v.firmaImpresa.signedAt))}` : 'Non ancora firmato'}
          </div>
          <div style="display:flex; gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-sign-imp">${v.firmaImpresa ? 'Rifirma' : 'Firma ora'}</button>
            ${v.firmaImpresa ? `<button type="button" class="btn btn-sm btn-ghost" id="btn-clear-imp" style="color:var(--danger);">Rimuovi</button>` : ''}
          </div>
        </div>
      </div>

      <div class="card card-pad" style="margin-top:14px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between;">
        <div>
          <div style="font-weight:800;">Esporta o condividi verbale</div>
          <div style="font-size:13px; color:var(--ink-secondary);">Genera il documento A4 pronto per la stampa o salvataggio PDF con note, foto numerate e firme.</div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn" id="sig-share-txt">${ICONS.share} Condividi Testo</button>
          <button type="button" class="btn btn-dark" id="sig-open-pdf">${ICONS.print} Anteprima / PDF</button>
        </div>
      </div>
    `;

    const signDL = () => sig.openSignatureModal({
      title: 'Firma Direttore Lavori / Tecnico',
      defaultName: (v.firmaDL && v.firmaDL.nome) || (c && c.direttoreLavori) || '',
      onSave: async (data) => {
        v.firmaDL = data;
        if (v.firmaDL && v.firmaImpresa) v.stato = 'firmato';
        await saveVerbale(v);
        u.toast('Firma registrata', 'ok');
        renderVerbaleDetailView(document.getElementById('app-view'));
      }
    });
    const signImp = () => sig.openSignatureModal({
      title: 'Firma Impresa / Referente',
      defaultName: (v.firmaImpresa && v.firmaImpresa.nome) || (c && c.impresa) || '',
      onSave: async (data) => {
        v.firmaImpresa = data;
        if (v.firmaDL && v.firmaImpresa) v.stato = 'firmato';
        await saveVerbale(v);
        u.toast('Firma registrata', 'ok');
        renderVerbaleDetailView(document.getElementById('app-view'));
      }
    });

    panel.querySelector('#sig-open-dl').addEventListener('click', signDL);
    panel.querySelector('#btn-sign-dl').addEventListener('click', signDL);
    panel.querySelector('#sig-open-imp').addEventListener('click', signImp);
    panel.querySelector('#btn-sign-imp').addEventListener('click', signImp);

    const clDL = panel.querySelector('#btn-clear-dl');
    if (clDL) clDL.addEventListener('click', async () => {
      v.firmaDL = null;
      if (v.stato === 'firmato') v.stato = 'completato';
      await saveVerbale(v);
      renderVerbaleDetailView(document.getElementById('app-view'));
    });
    const clImp = panel.querySelector('#btn-clear-imp');
    if (clImp) clImp.addEventListener('click', async () => {
      v.firmaImpresa = null;
      if (v.stato === 'firmato') v.stato = 'completato';
      await saveVerbale(v);
      renderVerbaleDetailView(document.getElementById('app-view'));
    });

    panel.querySelector('#sig-open-pdf').addEventListener('click', () => navigate('print-preview'));
    panel.querySelector('#sig-share-txt').addEventListener('click', () => prt.shareVerbaleSummary(v, c, state.activeFotos));
  }

  /* ---------------- View: Print Preview ---------------- */
  function renderPrintPreviewView(root) {
    const v = getActiveVerbale();
    if (!v) {
      navigate('verbali');
      return;
    }
    const c = getCantiereById(v.cantiereId);
    root.innerHTML = `
      <div class="print-toolbar">
        <span style="font-size:13.5px; color:var(--ink-secondary); font-weight:600;">
          Usa "Salva come PDF" nella finestra di stampa per esportare il file.
        </span>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="pr-share">${ICONS.share} Condividi testo</button>
          <button type="button" class="btn btn-primary btn-sm" id="pr-print">${ICONS.print} Stampa / Salva PDF</button>
        </div>
      </div>
      ${prt.renderVerbaleSheetHTML(v, c, state.activeFotos)}
    `;
    root.querySelector('#pr-print').addEventListener('click', () => window.print());
    root.querySelector('#pr-share').addEventListener('click', () => prt.shareVerbaleSummary(v, c, state.activeFotos));
  }

  /* ---------------- View: Cantieri ---------------- */
  function renderCantieriView(root) {
    root.innerHTML = `
      ${
        state.cantieri.length === 0
          ? `
            <div class="empty-state">
              <h3>Nessun cantiere registrato</h3>
              <p>Aggiungi i tuoi cantieri per organizzare meglio verbali, indirizzi, imprese e referenti.</p>
              <button class="btn btn-primary" id="empty-new-cantiere" type="button">${ICONS.plus} Aggiungi Cantiere</button>
            </div>
          `
          : `
            <div class="cantieri-grid">
              ${state.cantieri.map((c) => {
                const countV = state.verbali.filter((v) => v.cantiereId === c.id).length;
                return `
                  <article class="cantiere-card">
                    <div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <span class="cantiere-code">${u.esc(c.codice || 'CANTIERE')}</span>
                        <span class="badge badge-cat">${countV} verbali</span>
                      </div>
                      <h3>${u.esc(c.nome)}</h3>
                    </div>
                    <div class="cantiere-info">
                      ${c.indirizzo ? `<div>${ICONS.pin} ${u.esc(c.indirizzo)}</div>` : ''}
                      ${c.committente ? `<div><strong>Committente:</strong> ${u.esc(c.committente)}</div>` : ''}
                      ${c.impresa ? `<div><strong>Impresa:</strong> ${u.esc(c.impresa)}</div>` : ''}
                      ${c.direttoreLavori ? `<div><strong>DL:</strong> ${u.esc(c.direttoreLavori)}</div>` : ''}
                      ${c.note ? `<div style="margin-top:4px; color:var(--ink-muted); font-size:12.5px;">${u.esc(c.note)}</div>` : ''}
                    </div>
                    <div class="cantiere-actions">
                      <button type="button" class="btn btn-primary btn-sm" data-new-v-c="${u.esc(c.id)}">${ICONS.plus} Nuovo Verbale</button>
                      <button type="button" class="btn btn-sm" data-filter-c="${u.esc(c.id)}">Vedi Verbali</button>
                      <button type="button" class="btn btn-sm" data-edit-c="${u.esc(c.id)}">${ICONS.edit}</button>
                      <button type="button" class="btn btn-sm btn-ghost" data-del-c="${u.esc(c.id)}" style="margin-left:auto; color:var(--danger);">${ICONS.trash}</button>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `
      }
    `;

    const emptyBtn = root.querySelector('#empty-new-cantiere');
    if (emptyBtn) emptyBtn.addEventListener('click', () => openCantiereModal());

    root.querySelectorAll('[data-new-v-c]').forEach((btn) => {
      btn.addEventListener('click', () => openNewVerbaleModal(btn.dataset.newVC));
    });
    root.querySelectorAll('[data-filter-c]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filterCantiere = btn.dataset.filterC;
        navigate('verbali');
      });
    });
    root.querySelectorAll('[data-edit-c]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = getCantiereById(btn.dataset.editC);
        if (c) openCantiereModal(c);
      });
    });
    root.querySelectorAll('[data-del-c]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const c = getCantiereById(btn.dataset.delC);
        if (!c) return;
        const countV = state.verbali.filter((v) => v.cantiereId === c.id).length;
        if (!window.confirm(`Eliminare il cantiere "${c.nome}"${countV ? ` e i suoi ${countV} verbali con relative foto` : ''}?`)) return;
        await db.deleteCantiereCascade(c.id);
        await reloadData();
        u.toast('Cantiere eliminato');
        renderCantieriView(root);
      });
    });
  }

  /* ---------------- View: Archivio & Backup ---------------- */
  async function buildBackupPackage() {
    const payload = await db.exportAllData();
    const jsonStr = JSON.stringify(payload);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const fname = `cantierelog-backup-${u.todayISO()}-${hh}${mm}.json`;
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const file = typeof File === 'function' ? new File([blob], fname, { type: 'application/json' }) : null;
    const summary = `Backup CantiereLog del ${u.formatDateTimeIT(now.getTime())}: ${payload.cantieri.length} cantieri, ${payload.verbali.length} verbali, ${payload.foto.length} foto (${u.formatBytes(blob.size)}).`;
    return { payload, jsonStr, fname, blob, file, summary };
  }

  function supportsFileShare(file) {
    if (!file || !navigator.share || !navigator.canShare) return false;
    try {
      return navigator.canShare({ files: [file] });
    } catch (_) {
      return false;
    }
  }

  async function renderArchivioView(root) {
    const [est, lastBackupAt, savedEmail] = await Promise.all([
      db.estimateStorage(),
      db.getMeta('lastBackupAt'),
      db.getMeta('backupEmail')
    ]);
    const canNativeShare = Boolean(navigator.share);

    root.innerHTML = `
      <div class="archive-grid">
        <div class="card card-pad" style="display:flex; flex-direction:column; gap:12px;">
          <h2 style="margin:0; font-size:17px;">Spazio occupato sul dispositivo</h2>
          <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
            <div class="stat-card" style="padding:10px;">
              <div class="stat-label">Cantieri</div>
              <div class="stat-value" style="font-size:22px;">${state.cantieri.length}</div>
            </div>
            <div class="stat-card" style="padding:10px;">
              <div class="stat-label">Verbali</div>
              <div class="stat-value" style="font-size:22px;">${state.verbali.length}</div>
            </div>
            <div class="stat-card" style="padding:10px;">
              <div class="stat-label">Foto</div>
              <div class="stat-value" style="font-size:22px;">${est.fotoCount}</div>
            </div>
          </div>
          <div style="font-size:13.5px; color:var(--ink-secondary);">
            Peso foto archiviate: <strong>${u.formatBytes(est.totalFotoBytes)}</strong>
            ${est.quota ? ` &middot; Quota browser: ${u.formatBytes(est.quota)}` : ''}
          </div>
          <div style="font-size:12.5px; color:var(--ink-muted); line-height:1.45;">
            Le immagini vengono compresse automaticamente prima del salvataggio (max 1600px, JPEG) così puoi salvare centinaia di foto di cantiere anche offline.
          </div>
        </div>

        <div class="card card-pad" style="display:flex; flex-direction:column; gap:12px;">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <h2 style="margin:0; font-size:17px;">Invio diretto Backup</h2>
            ${
              lastBackupAt
                ? `<span class="badge badge-firmato">Ultimo: ${u.esc(u.formatDateTimeIT(lastBackupAt))}</span>`
                : `<span class="badge badge-in_corso">Nessun backup inviato</span>`
            }
          </div>
          <p style="margin:0; font-size:13.5px; color:var(--ink-secondary);">
            Invia direttamente il file di backup completo (<code>.json</code> con cantieri, verbali, note, firme e foto) su <strong>Google Drive, WhatsApp, Email, Telegram</strong> o AirDrop.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:9px;">
            <button type="button" class="btn btn-primary" id="ar-send-share" style="flex:1 1 200px;">${ICONS.share} ${canNativeShare ? 'Invia Backup (Drive / App)' : 'Prepara e Scarica Backup'}</button>
            <button type="button" class="btn" id="ar-export">${ICONS.download} Scarica JSON</button>
          </div>
          <div class="field" style="padding-top:10px; border-top:1px dashed var(--border);">
            <label for="ar-backup-email">Email destinatario predefinita (opzionale)</label>
            <div class="field-row-inline">
              <input id="ar-backup-email" type="email" value="${u.esc(savedEmail || '')}" placeholder="es. ufficio@tuodominio.it">
              <button type="button" class="btn btn-dark" id="ar-send-email" style="flex-shrink:0;">${ICONS.mail} Email</button>
            </div>
            <span style="font-size:11.5px; color:var(--ink-muted); line-height:1.4;">
              Su smartphone usa <strong>Invia Backup (Drive / App)</strong> per allegare automaticamente il file. Il tasto <strong>Email</strong> scarica il file e apre una bozza già indirizzata (ti basta allegare il <code>.json</code> scaricato).
            </span>
          </div>
        </div>

        <div class="card card-pad" style="display:flex; flex-direction:column; gap:12px;">
          <h2 style="margin:0; font-size:17px;">Ripristino / Importa Backup</h2>
          <p style="margin:0; font-size:13.5px; color:var(--ink-secondary);">
            Se hai un file di backup <code>.json</code> (es. salvato su Google Drive o inviato dal telefono al PC), importalo qui per unire o ripristinare tutti i dati.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button type="button" class="btn btn-dark" id="ar-import">${ICONS.upload} Importa Backup JSON</button>
          </div>
        </div>

        <div class="card card-pad" style="display:flex; flex-direction:column; gap:12px;">
          <h2 style="margin:0; font-size:17px;">Dati di esempio / Pulizia</h2>
          <p style="margin:0; font-size:13.5px; color:var(--ink-secondary);">
            Puoi ripristinare i dati dimostrativi oppure azzerare l'archivio locale per ripartire da zero.
          </p>
          <div style="display:flex; flex-wrap:wrap; gap:10px;">
            <button type="button" class="btn" id="ar-reset-demo">Carica verbale demo</button>
            <button type="button" class="btn btn-danger" id="ar-clear-all">${ICONS.trash} Svuota archivio</button>
          </div>
        </div>
      </div>
    `;

    const emailInput = root.querySelector('#ar-backup-email');
    emailInput.addEventListener('change', async () => {
      await db.setMeta('backupEmail', emailInput.value.trim());
    });

    const markBackupDone = async () => {
      await db.setMeta('lastBackupAt', Date.now());
      renderArchivioView(root);
    };

    root.querySelector('#ar-send-share').addEventListener('click', async () => {
      u.toast('Preparazione backup…', 'info', 1600);
      try {
        const pkg = await buildBackupPackage();
        if (supportsFileShare(pkg.file)) {
          await navigator.share({
            files: [pkg.file],
            title: `Backup CantiereLog ${u.formatDateIT(u.todayISO())}`,
            text: pkg.summary
          });
          u.toast('Backup inviato con successo!', 'ok');
          await markBackupDone();
        } else {
          u.downloadFile(pkg.fname, pkg.blob, 'application/json');
          u.toast('File backup scaricato! Caricalo su Google Drive o invialo via email.', 'ok', 4200);
          await markBackupDone();
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
        u.toast('Impossibile aprire la condivisione diretta: provo il download.', 'info', 2500);
        try {
          const pkg = await buildBackupPackage();
          u.downloadFile(pkg.fname, pkg.blob, 'application/json');
          await markBackupDone();
        } catch (_) {
          u.toast('Errore durante la creazione del backup.', 'err');
        }
      }
    });

    root.querySelector('#ar-export').addEventListener('click', async () => {
      u.toast('Preparazione backup…', 'info', 1600);
      const pkg = await buildBackupPackage();
      u.downloadFile(pkg.fname, pkg.blob, 'application/json');
      u.toast(`Backup scaricato (${pkg.payload.verbali.length} verbali, ${pkg.payload.foto.length} foto)`, 'ok');
      await markBackupDone();
    });

    root.querySelector('#ar-send-email').addEventListener('click', async () => {
      const to = emailInput.value.trim();
      await db.setMeta('backupEmail', to);
      const pkg = await buildBackupPackage();
      u.downloadFile(pkg.fname, pkg.blob, 'application/json');

      const subject = encodeURIComponent(`Backup CantiereLog — ${u.formatDateIT(u.todayISO())}`);
      const body = encodeURIComponent(
        `${pkg.summary}\n\nFile di backup scaricato: ${pkg.fname}\n(Allega questo file .json all'email prima di inviare.)`
      );
      window.location.href = `mailto:${encodeURIComponent(to)}?subject=${subject}&body=${body}`;
      u.toast(`Backup scaricato (${pkg.fname}). Allegalo alla bozza email aperta!`, 'ok', 4800);
      await markBackupDone();
    });

    root.querySelector('#ar-import').addEventListener('click', () => {
      document.getElementById('input-import-json').click();
    });

    root.querySelector('#ar-reset-demo').addEventListener('click', async () => {
      await db.setMeta('seeded', false);
      await db.seedIfEmpty();
      await reloadData();
      u.toast('Dati di esempio caricati', 'ok');
      renderArchivioView(root);
    });

    root.querySelector('#ar-clear-all').addEventListener('click', async () => {
      if (!window.confirm('Confermi la cancellazione di TUTTI i cantieri, verbali e foto salvati su questo dispositivo? Questa azione non è annullabile (fai prima un backup!).')) return;
      await db.clearAllData();
      state.activeVerbaleId = null;
      state.activeFotos = [];
      await reloadData();
      u.toast('Archivio svuotato');
      renderArchivioView(root);
    });
  }

  /* ---------------- Camera & File Attachment Flows ---------------- */
  async function savePhotoRecord(verbaleId, noteId, imgData) {
    const record = {
      id: u.uid('foto'),
      verbaleId,
      noteId: noteId || null,
      didascalia: '',
      dataUrl: imgData.dataUrl,
      thumbUrl: imgData.thumbUrl,
      width: imgData.width,
      height: imgData.height,
      size: imgData.size,
      gps: imgData.gps || null,
      annotated: false,
      createdAt: Date.now()
    };
    await db.put('foto', record);
    await reloadData();
    return record;
  }

  async function launchCameraForVerbale(verbaleId, noteId) {
    const v = state.verbali.find((x) => x.id === verbaleId);
    state.pendingPhotoVerbaleId = verbaleId;
    state.pendingPhotoNoteId = noteId || null;

    cam.openCameraModal({
      attachGps: state.attachGps,
      verbaleLabel: v ? `${v.numero} · ${v.titolo}` : '',
      onCapture: async (imgData) => {
        await savePhotoRecord(verbaleId, noteId, imgData);
      },
      onClose: async (count) => {
        if (count > 0 && state.view === 'verbale-detail' && state.activeVerbaleId === verbaleId) {
          state.activeFotos = await db.getFotoByVerbale(verbaleId);
          if (!noteId) state.detailTab = 'foto';
          renderVerbaleDetailView(document.getElementById('app-view'));
        }
      }
    });
  }

  function launchGalleryForVerbale(verbaleId, noteId) {
    state.pendingPhotoVerbaleId = verbaleId;
    state.pendingPhotoNoteId = noteId || null;
    document.getElementById('input-gallery-files').click();
  }

  async function handleFileInputsChange(fileList) {
    const files = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!files.length) return;
    let targetVerbaleId = state.pendingPhotoVerbaleId || state.activeVerbaleId;
    const targetNoteId = state.pendingPhotoNoteId || null;

    if (!targetVerbaleId) {
      const created = await createQuickVerbale();
      targetVerbaleId = created.id;
    }

    const gps = state.attachGps ? await u.getCurrentGPS(4000) : null;
    for (const file of files) {
      try {
        const compressed = await u.compressImageSource(file, 1600, 0.82);
        await savePhotoRecord(targetVerbaleId, targetNoteId, { ...compressed, gps });
      } catch (_) {
        u.toast(`Impossibile leggere ${file.name}`, 'err');
      }
    }

    u.toast(files.length === 1 ? 'Foto allegata al verbale' : `${files.length} foto allegate al verbale`, 'ok');
    state.activeVerbaleId = targetVerbaleId;
    state.activeFotos = await db.getFotoByVerbale(targetVerbaleId);
    state.pendingPhotoVerbaleId = null;
    state.pendingPhotoNoteId = null;
    if (state.view !== 'verbale-detail') {
      navigate('verbale-detail', { verbaleId: targetVerbaleId, tab: 'foto' });
    } else {
      if (!targetNoteId) state.detailTab = 'foto';
      renderVerbaleDetailView(document.getElementById('app-view'));
    }
  }

  async function createQuickVerbale(cantiereId) {
    const cid = cantiereId || (state.cantieri[0] ? state.cantieri[0].id : '');
    const v = {
      id: u.uid('verb'),
      numero: u.nextVerbaleNumber(state.verbali),
      titolo: `Sopralluogo ${u.formatDateIT(u.todayISO())}`,
      cantiereId: cid,
      tipo: 'sopralluogo',
      stato: 'in_corso',
      data: u.todayISO(),
      ora: u.nowTimeISO(),
      meteo: 'sereno',
      temperatura: '',
      presenti: [],
      note: [],
      conclusioni: '',
      firmaDL: null,
      firmaImpresa: null,
      isDemo: false,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await saveVerbale(v);
    return v;
  }

  function handleQuickPhotoAction() {
    if (state.view === 'verbale-detail' && state.activeVerbaleId) {
      launchCameraForVerbale(state.activeVerbaleId, null);
      return;
    }
    if (state.verbali.length === 0) {
      createQuickVerbale().then((v) => {
        navigate('verbale-detail', { verbaleId: v.id, tab: 'foto' }).then(() => {
          launchCameraForVerbale(v.id, null);
        });
      });
      return;
    }

    const modalRoot = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="Dove allegare la foto">
        <div class="modal-header">
          <h3>Scatta e allega foto</h3>
          <button type="button" class="icon-btn no-border" id="qp-close">&times;</button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:10px;">
          <button type="button" class="btn btn-primary btn-lg" id="qp-new" style="justify-content:flex-start;">
            ${ICONS.plus} Crea nuovo verbale e scatta subito
          </button>
          <div style="font-size:12px; font-weight:700; color:var(--ink-muted); text-transform:uppercase; margin-top:6px;">
            Oppure allega a un verbale esistente
          </div>
          ${state.verbali.slice(0, 5).map((v) => {
            const c = getCantiereById(v.cantiereId);
            return `
              <button type="button" class="btn" data-qp-v="${u.esc(v.id)}" style="justify-content:space-between; text-align:left; min-height:52px; padding:8px 12px;">
                <span style="min-width:0; overflow:hidden; text-overflow:ellipsis;">
                  <strong>${u.esc(v.numero)}</strong> · ${u.esc(v.titolo)}<br>
                  <small style="color:var(--ink-muted); font-weight:600;">${u.esc(c ? c.nome : 'Senza cantiere')}</small>
                </span>
                ${ICONS.camera}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);
    backdrop.querySelector('#qp-close').addEventListener('click', () => backdrop.remove());
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.remove(); });
    backdrop.querySelector('#qp-new').addEventListener('click', async () => {
      backdrop.remove();
      const v = await createQuickVerbale();
      await navigate('verbale-detail', { verbaleId: v.id, tab: 'foto' });
      launchCameraForVerbale(v.id, null);
    });
    backdrop.querySelectorAll('[data-qp-v]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const vid = btn.dataset.qpV;
        backdrop.remove();
        await navigate('verbale-detail', { verbaleId: vid, tab: 'foto' });
        launchCameraForVerbale(vid, null);
      });
    });
  }

  /* ---------------- Modals: New Verbale, Cantiere, Edit Note, Lightbox ---------------- */
  function openNewVerbaleModal(preselectedCantiereId = '') {
    const modalRoot = document.getElementById('modal-root');
    const suggestedNum = u.nextVerbaleNumber(state.verbali);
    const defaultCid = preselectedCantiereId || (state.cantieri[0] ? state.cantieri[0].id : '');

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="Nuovo Verbale">
        <div class="modal-header">
          <h3>Nuovo verbale di cantiere</h3>
          <button type="button" class="icon-btn no-border" id="nv-close">&times;</button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          <div class="form-grid cols-2">
            <div class="field">
              <label for="nv-numero">Numero</label>
              <input id="nv-numero" type="text" value="${u.esc(suggestedNum)}">
            </div>
            <div class="field">
              <label for="nv-tipo">Tipo verbale</label>
              <select id="nv-tipo">
                ${Object.entries(u.TIPO_LABELS).map(([k, lbl]) => `<option value="${k}">${lbl}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="field">
            <label for="nv-titolo">Titolo / Oggetto</label>
            <input id="nv-titolo" type="text" placeholder="es. Sopralluogo fondazioni e impianti piano terra" autofocus>
          </div>
          <div class="field">
            <label for="nv-cantiere">Cantiere</label>
            <select id="nv-cantiere">
              <option value="">— Seleziona cantiere (opzionale) —</option>
              ${state.cantieri.map((c) => `<option value="${u.esc(c.id)}" ${defaultCid === c.id ? 'selected' : ''}>${u.esc(c.nome)}</option>`).join('')}
            </select>
          </div>
          <div class="form-grid cols-2">
            <div class="field">
              <label for="nv-data">Data</label>
              <input id="nv-data" type="date" value="${u.todayISO()}">
            </div>
            <div class="field">
              <label for="nv-ora">Ora</label>
              <input id="nv-ora" type="time" value="${u.nowTimeISO()}">
            </div>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="nv-cancel">Annulla</button>
          <button type="button" class="btn btn-primary" id="nv-create">Crea e apri verbale</button>
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#nv-close').addEventListener('click', close);
    backdrop.querySelector('#nv-cancel').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
    setTimeout(() => {
      const inp = backdrop.querySelector('#nv-titolo');
      if (inp) inp.focus();
    }, 30);

    backdrop.querySelector('#nv-create').addEventListener('click', async () => {
      const titolo = backdrop.querySelector('#nv-titolo').value.trim() || `Sopralluogo ${u.formatDateIT(backdrop.querySelector('#nv-data').value)}`;
      const cantiereId = backdrop.querySelector('#nv-cantiere').value;
      const c = getCantiereById(cantiereId);
      const v = {
        id: u.uid('verb'),
        numero: backdrop.querySelector('#nv-numero').value.trim() || suggestedNum,
        titolo,
        cantiereId,
        tipo: backdrop.querySelector('#nv-tipo').value,
        stato: 'in_corso',
        data: backdrop.querySelector('#nv-data').value || u.todayISO(),
        ora: backdrop.querySelector('#nv-ora').value || u.nowTimeISO(),
        meteo: 'sereno',
        temperatura: '',
        presenti: c && c.direttoreLavori ? [`${c.direttoreLavori} (DL)`] : [],
        note: [],
        conclusioni: '',
        firmaDL: null,
        firmaImpresa: null,
        isDemo: false,
        createdAt: Date.now(),
        updatedAt: Date.now()
      };
      await saveVerbale(v);
      close();
      u.toast(`Verbale ${v.numero} creato`, 'ok');
      navigate('verbale-detail', { verbaleId: v.id, tab: 'note' });
    });
  }

  function openCantiereModal(existing = null) {
    const modalRoot = document.getElementById('modal-root');
    const c = existing || {};
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="${existing ? 'Modifica Cantiere' : 'Nuovo Cantiere'}">
        <div class="modal-header">
          <h3>${existing ? 'Modifica cantiere' : 'Nuovo cantiere'}</h3>
          <button type="button" class="icon-btn no-border" id="cm-close">&times;</button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:11px;">
          <div class="form-grid cols-2">
            <div class="field">
              <label for="cm-codice">Codice</label>
              <input id="cm-codice" type="text" value="${u.esc(c.codice || `C-${new Date().getFullYear()}-${String(state.cantieri.length + 1).padStart(2, '0')}`)}">
            </div>
            <div class="field">
              <label for="cm-committente">Committente</label>
              <input id="cm-committente" type="text" value="${u.esc(c.committente || '')}" placeholder="es. Rossi Immobiliare">
            </div>
          </div>
          <div class="field">
            <label for="cm-nome">Nome Cantiere *</label>
            <input id="cm-nome" type="text" value="${u.esc(c.nome || '')}" placeholder="es. Ristrutturazione Via Roma 10">
          </div>
          <div class="field">
            <label for="cm-indirizzo">Indirizzo</label>
            <input id="cm-indirizzo" type="text" value="${u.esc(c.indirizzo || '')}" placeholder="Via, città, provincia">
          </div>
          <div class="form-grid cols-2">
            <div class="field">
              <label for="cm-impresa">Impresa Esecutrice</label>
              <input id="cm-impresa" type="text" value="${u.esc(c.impresa || '')}">
            </div>
            <div class="field">
              <label for="cm-dl">Direttore Lavori</label>
              <input id="cm-dl" type="text" value="${u.esc(c.direttoreLavori || '')}">
            </div>
          </div>
          <div class="field">
            <label for="cm-note">Note generali cantiere</label>
            <textarea id="cm-note" placeholder="Orari accesso, riferimenti citofono, note sicurezza...">${u.esc(c.note || '')}</textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="cm-cancel">Annulla</button>
          <button type="button" class="btn btn-primary" id="cm-save">Salva cantiere</button>
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#cm-close').addEventListener('click', close);
    backdrop.querySelector('#cm-cancel').addEventListener('click', close);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

    backdrop.querySelector('#cm-save').addEventListener('click', async () => {
      const nome = backdrop.querySelector('#cm-nome').value.trim();
      if (!nome) {
        u.toast('Inserisci almeno il nome del cantiere.', 'err');
        backdrop.querySelector('#cm-nome').focus();
        return;
      }
      const record = {
        id: existing ? existing.id : u.uid('cant'),
        codice: backdrop.querySelector('#cm-codice').value.trim(),
        nome,
        indirizzo: backdrop.querySelector('#cm-indirizzo').value.trim(),
        committente: backdrop.querySelector('#cm-committente').value.trim(),
        impresa: backdrop.querySelector('#cm-impresa').value.trim(),
        direttoreLavori: backdrop.querySelector('#cm-dl').value.trim(),
        note: backdrop.querySelector('#cm-note').value.trim(),
        isDemo: false,
        createdAt: existing ? existing.createdAt : Date.now()
      };
      await db.put('cantieri', record);
      await reloadData();
      close();
      u.toast(existing ? 'Cantiere aggiornato' : 'Cantiere aggiunto', 'ok');
      render();
    });
  }

  function openEditNoteModal(verbale, note) {
    const modalRoot = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="Modifica Nota">
        <div class="modal-header">
          <h3>Modifica nota</h3>
          <button type="button" class="icon-btn no-border" id="en-close">&times;</button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          <div class="form-grid cols-2">
            <div class="field">
              <label for="en-cat">Categoria</label>
              <select id="en-cat">
                ${u.NOTE_CATEGORIES.map((cat) => `<option value="${u.esc(cat)}" ${note.categoria === cat ? 'selected' : ''}>${u.esc(cat)}</option>`).join('')}
              </select>
            </div>
            <div class="field">
              <label for="en-prio">Priorità</label>
              <select id="en-prio">
                <option value="bassa" ${note.priorita === 'bassa' ? 'selected' : ''}>Bassa</option>
                <option value="media" ${note.priorita === 'media' ? 'selected' : ''}>Media</option>
                <option value="alta" ${note.priorita === 'alta' ? 'selected' : ''}>Alta / Urgente</option>
              </select>
            </div>
          </div>
          <div class="field">
            <label for="en-text">Testo della nota</label>
            <textarea id="en-text" style="min-height:130px;">${u.esc(note.testo || '')}</textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="en-cancel">Annulla</button>
          <button type="button" class="btn btn-primary" id="en-save">Salva modifiche</button>
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#en-close').addEventListener('click', close);
    backdrop.querySelector('#en-cancel').addEventListener('click', close);
    backdrop.querySelector('#en-save').addEventListener('click', async () => {
      const txt = backdrop.querySelector('#en-text').value.trim();
      if (!txt) {
        u.toast('Il testo non può essere vuoto.', 'err');
        return;
      }
      note.categoria = backdrop.querySelector('#en-cat').value;
      note.priorita = backdrop.querySelector('#en-prio').value;
      note.testo = txt;
      await saveVerbale(verbale);
      close();
      u.toast('Nota aggiornata', 'ok');
      renderVerbaleDetailView(document.getElementById('app-view'));
    });
  }

  function openAnnotatorForPhoto(photo) {
    ann.openAnnotatorModal(photo, {
      onSave: async (compressed) => {
        photo.dataUrl = compressed.dataUrl;
        photo.thumbUrl = compressed.thumbUrl;
        photo.width = compressed.width;
        photo.height = compressed.height;
        photo.size = compressed.size;
        photo.annotated = true;
        await db.put('foto', photo);
        await reloadData();
        u.toast('Annotazioni salvate sulla foto', 'ok');
        renderVerbaleDetailView(document.getElementById('app-view'));
      }
    });
  }

  function openLightboxModal(photo, num, verbale) {
    const modalRoot = document.getElementById('modal-root');
    const noteIdx = photo.noteId ? (verbale.note || []).findIndex((n) => n.id === photo.noteId) : -1;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fullscreen';
    backdrop.innerHTML = `
      <div class="camera-shell" role="dialog" aria-modal="true" aria-label="Foto ${num}">
        <div class="camera-topbar">
          <div>
            <div style="font-weight:800;">Foto ${num}${photo.annotated ? ' · Annotata' : ''}</div>
            <div style="font-size:12px; color:rgba(255,255,255,0.7);">${u.esc(u.formatDateTimeIT(photo.createdAt))}${noteIdx >= 0 ? ` · Rif. Nota #${noteIdx + 1}` : ''}</div>
          </div>
          <div class="camera-topbar-actions">
            <button type="button" class="cam-pill-btn" id="lb-annotate">Annota</button>
            <button type="button" class="cam-pill-btn" id="lb-download">Scarica</button>
            <button type="button" class="cam-pill-btn" id="lb-close">Chiudi</button>
          </div>
        </div>
        <div class="lightbox-body">
          <img src="${photo.dataUrl}" alt="Foto ${num}">
        </div>
        <div class="lightbox-caption">
          <div style="font-weight:600; font-size:14.5px;">${u.esc(photo.didascalia || 'Senza didascalia')}</div>
          ${photo.gps ? `<div style="font-family:monospace; font-size:12px; color:rgba(255,255,255,0.72); margin-top:4px;">GPS: ${photo.gps.lat}, ${photo.gps.lng} (±${photo.gps.acc}m)</div>` : ''}
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);

    backdrop.querySelector('#lb-close').addEventListener('click', () => backdrop.remove());
    backdrop.querySelector('#lb-annotate').addEventListener('click', () => {
      backdrop.remove();
      openAnnotatorForPhoto(photo);
    });
    backdrop.querySelector('#lb-download').addEventListener('click', () => {
      const a = document.createElement('a');
      a.href = photo.dataUrl;
      a.download = `${verbale.numero || 'verbale'}-foto-${num}.jpg`;
      a.click();
    });
  }

  /* ---------------- Voice Dictation (Web Speech API) ---------------- */
  function stopSpeechIfRunning() {
    if (state.speechRec) {
      try { state.speechRec.stop(); } catch (_) {}
      state.speechRec = null;
    }
    state.isListening = false;
  }

  function toggleSpeechDictation(textarea, micBtn) {
    if (state.isListening) {
      stopSpeechIfRunning();
      micBtn.classList.remove('listening');
      micBtn.querySelector('span').textContent = 'Detta';
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      u.toast('Dettatura vocale non supportata in questo browser.', 'err');
      return;
    }
    const rec = new SR();
    rec.lang = 'it-IT';
    rec.continuous = true;
    rec.interimResults = false;
    const baseText = textarea.value ? textarea.value.trimEnd() + ' ' : '';
    let appended = '';

    rec.onstart = () => {
      state.isListening = true;
      micBtn.classList.add('listening');
      micBtn.querySelector('span').textContent = 'Stop';
      u.toast('Ascolto attivo (IT)… parla ora', 'info', 2000);
    };
    rec.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          appended += event.results[i][0].transcript + ' ';
        }
      }
      textarea.value = baseText + appended.trim();
    };
    rec.onerror = () => {
      u.toast('Microfono non disponibile o permesso negato.', 'err');
    };
    rec.onend = () => {
      state.isListening = false;
      state.speechRec = null;
      if (micBtn) {
        micBtn.classList.remove('listening');
        const sp = micBtn.querySelector('span');
        if (sp) sp.textContent = 'Detta';
      }
    };
    state.speechRec = rec;
    rec.start();
  }

  /* ---------------- Online/Offline Banner ---------------- */
  function updateConnectionStatus() {
    const el = document.getElementById('connection-status');
    if (!el) return;
    if (navigator.onLine) {
      el.classList.remove('is-offline');
      el.innerHTML = `<span class="status-dot"></span><span>Online · salvataggio locale</span>`;
    } else {
      el.classList.add('is-offline');
      el.innerHTML = `<span class="status-dot"></span><span>Offline · lavori in locale</span>`;
    }
  }

  /* ---------------- Bootstrap ---------------- */
  async function init() {
    await db.openDB();
    await db.seedIfEmpty();
    await reloadData();

    // Global nav listeners
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => navigate(btn.dataset.nav));
    });
    document.getElementById('side-new-verbale').addEventListener('click', () => openNewVerbaleModal());
    document.getElementById('side-quick-photo').addEventListener('click', handleQuickPhotoAction);
    document.getElementById('bnav-quick-photo').addEventListener('click', handleQuickPhotoAction);

    // File inputs
    document.getElementById('input-camera-native').addEventListener('change', (e) => {
      handleFileInputsChange(e.target.files);
      e.target.value = '';
    });
    document.getElementById('input-gallery-files').addEventListener('change', (e) => {
      handleFileInputsChange(e.target.files);
      e.target.value = '';
    });
    document.getElementById('input-import-json').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const payload = JSON.parse(text);
        const replace = window.confirm('Vuoi SOSTITUIRE l’archivio attuale con questo backup? (Premi Annulla per UNIRE i dati.)');
        const stats = await db.importAllData(payload, { replace });
        await reloadData();
        u.toast(`Importati ${stats.cantieri} cantieri, ${stats.verbali} verbali, ${stats.foto} foto`, 'ok');
        render();
      } catch (err) {
        u.toast(err.message || 'Errore durante l’importazione del backup.', 'err');
      }
    });

    window.addEventListener('online', updateConnectionStatus);
    window.addEventListener('offline', updateConnectionStatus);
    updateConnectionStatus();

    // Register Service Worker only over HTTP(S)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.protocol === 'http:')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    render();
  }

  window.CL.app = { init, navigate, state };
  document.addEventListener('DOMContentLoaded', init);
})();
