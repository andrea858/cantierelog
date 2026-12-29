/* ==========================================================================
   CantiereLog — IndexedDB Storage Layer (with localStorage fallback note)
   Stores: cantieri, verbali, foto, meta
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  const DB_NAME = 'cantierelog_db';
  const DB_VERSION = 1;
  let dbInstance = null;

  function openDB() {
    if (dbInstance) return Promise.resolve(dbInstance);
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('cantieri')) {
          db.createObjectStore('cantieri', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('verbali')) {
          const vs = db.createObjectStore('verbali', { keyPath: 'id' });
          vs.createIndex('by_cantiere', 'cantiereId', { unique: false });
          vs.createIndex('by_data', 'data', { unique: false });
        }
        if (!db.objectStoreNames.contains('foto')) {
          const fs = db.createObjectStore('foto', { keyPath: 'id' });
          fs.createIndex('by_verbale', 'verbaleId', { unique: false });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };
      req.onsuccess = (e) => {
        dbInstance = e.target.result;
        resolve(dbInstance);
      };
      req.onerror = () => reject(req.error);
    });
  }

  function tx(storeName, mode = 'readonly') {
    return openDB().then((db) => {
      const t = db.transaction(storeName, mode);
      return t.objectStore(storeName);
    });
  }

  function reqToPromise(req) {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function getAll(storeName) {
    const store = await tx(storeName, 'readonly');
    return reqToPromise(store.getAll());
  }

  async function getById(storeName, id) {
    const store = await tx(storeName, 'readonly');
    return reqToPromise(store.get(id));
  }

  async function put(storeName, item) {
    const store = await tx(storeName, 'readwrite');
    return reqToPromise(store.put(item));
  }

  async function del(storeName, id) {
    const store = await tx(storeName, 'readwrite');
    return reqToPromise(store.delete(id));
  }

  async function getFotoByVerbale(verbaleId) {
    const store = await tx('foto', 'readonly');
    const idx = store.index('by_verbale');
    const rows = await reqToPromise(idx.getAll(verbaleId));
    return rows.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  }

  async function deleteVerbaleCascade(verbaleId) {
    const fotos = await getFotoByVerbale(verbaleId);
    for (const f of fotos) {
      await del('foto', f.id);
    }
    await del('verbali', verbaleId);
  }

  async function deleteCantiereCascade(cantiereId) {
    const verbali = await getAll('verbali');
    for (const v of verbali) {
      if (v.cantiereId === cantiereId) {
        await deleteVerbaleCascade(v.id);
      }
    }
    await del('cantieri', cantiereId);
  }

  async function getMeta(key) {
    const row = await getById('meta', key);
    return row ? row.value : undefined;
  }

  async function setMeta(key, value) {
    return put('meta', { key, value });
  }

  async function exportAllData() {
    const [cantieri, verbali, foto] = await Promise.all([
      getAll('cantieri'),
      getAll('verbali'),
      getAll('foto')
    ]);
    return {
      app: 'CantiereLog',
      version: 1,
      exportedAt: new Date().toISOString(),
      cantieri,
      verbali,
      foto
    };
  }

  async function importAllData(payload, { replace = false } = {}) {
    if (!payload || !Array.isArray(payload.cantieri) || !Array.isArray(payload.verbali)) {
      throw new Error('File di backup non valido.');
    }
    if (replace) {
      const db = await openDB();
      await Promise.all(
        ['cantieri', 'verbali', 'foto'].map((s) =>
          new Promise((res, rej) => {
            const t = db.transaction(s, 'readwrite');
            const r = t.objectStore(s).clear();
            r.onsuccess = () => res();
            r.onerror = () => rej(r.error);
          })
        )
      );
    }
    for (const c of payload.cantieri || []) await put('cantieri', c);
    for (const v of payload.verbali || []) await put('verbali', v);
    for (const f of payload.foto || []) await put('foto', f);
    return {
      cantieri: (payload.cantieri || []).length,
      verbali: (payload.verbali || []).length,
      foto: (payload.foto || []).length
    };
  }

  async function clearAllData() {
    const db = await openDB();
    for (const s of ['cantieri', 'verbali', 'foto']) {
      await new Promise((res, rej) => {
        const t = db.transaction(s, 'readwrite');
        const r = t.objectStore(s).clear();
        r.onsuccess = () => res();
        r.onerror = () => rej(r.error);
      });
    }
    await setMeta('seeded', true);
  }

  async function seedIfEmpty() {
    const seeded = await getMeta('seeded');
    const cantieri = await getAll('cantieri');
    if (seeded || cantieri.length > 0) return;

    const u = window.CL.utils;
    const now = Date.now();
    const c1 = {
      id: 'cant_demo_1',
      codice: 'C-2026-01',
      nome: 'Residenza Parco Nord — Lotto B',
      indirizzo: 'Via Milano 48, Monza (MB)',
      committente: 'Immobiliare Nord S.r.l.',
      impresa: 'Costruzioni Rossi S.p.A.',
      direttoreLavori: 'Ing. Marco Ferri',
      cse: 'Geom. Laura Conti',
      note: 'Palazzina residenziale 4 piani f.t. + autorimessa interrata.',
      isDemo: true,
      createdAt: now - 86400000 * 5
    };
    const c2 = {
      id: 'cant_demo_2',
      codice: 'C-2026-02',
      nome: 'Ristrutturazione Scuola Via Verdi',
      indirizzo: 'Via G. Verdi 12, Bergamo (BG)',
      committente: 'Comune di Bergamo',
      impresa: 'EdilBergamo Soc. Coop.',
      direttoreLavori: 'Arch. Elena Riva',
      cse: 'Ing. Paolo Neri',
      note: 'Efficientamento energetico e rifacimento copertura.',
      isDemo: true,
      createdAt: now - 86400000 * 3
    };

    const n1Id = u.uid('nota');
    const n2Id = u.uid('nota');
    const v1 = {
      id: 'verb_demo_1',
      numero: `VS-${new Date().getFullYear()}-001`,
      titolo: 'Sopralluogo armatura solaio P2 e cappotto P1',
      cantiereId: c1.id,
      tipo: 'sopralluogo',
      stato: 'in_corso',
      data: u.todayISO(),
      ora: '09:30',
      meteo: 'sereno',
      temperatura: '14°C',
      presenti: [
        'Ing. Marco Ferri (DL)',
        'Capocantiere Luca Bianchi (Impresa)',
        'Geom. Laura Conti (CSE)'
      ],
      note: [
        {
          id: n1Id,
          categoria: 'Non conformità',
          priorita: 'alta',
          testo: 'Sulla campata est del solaio piano 2 mancano i distanziatori sotto rete elettrosaldata Ø8. Integrare e verificare il copriferro minimo di 3 cm prima del getto previsto per domani mattina.',
          createdAt: now - 3600000 * 2
        },
        {
          id: n2Id,
          categoria: 'Avanzamento',
          priorita: 'bassa',
          testo: 'Completata posa dei pannelli in EPS grafitato su facciata sud, piano 1. Tassellatura conforme allo schema di posa.',
          createdAt: now - 3600000
        }
      ],
      conclusioni: 'Prossimo sopralluogo fissato per verifica pre-getto entro 24 ore. L’impresa dovrà trasmettere foto dei distanziatori posati.',
      firmaDL: null,
      firmaImpresa: null,
      isDemo: true,
      createdAt: now - 3600000 * 3,
      updatedAt: now - 1800000
    };

    const p1Img = u.generateDemoSitePhoto('armatura');
    const p2Img = u.generateDemoSitePhoto('facciata');

    const f1 = {
      id: 'foto_demo_1',
      verbaleId: v1.id,
      noteId: n1Id,
      didascalia: 'Armatura solaio P2 — zona est priva di distanziatori',
      dataUrl: p1Img.dataUrl,
      thumbUrl: p1Img.thumbUrl,
      width: p1Img.width,
      height: p1Img.height,
      size: p1Img.size,
      gps: { lat: 45.584501, lng: 9.274412, acc: 8 },
      annotated: true,
      createdAt: now - 3600000 * 2 + 120000
    };
    const f2 = {
      id: 'foto_demo_2',
      verbaleId: v1.id,
      noteId: n2Id,
      didascalia: 'Facciata sud — posa pannelli isolanti piano 1 completata',
      dataUrl: p2Img.dataUrl,
      thumbUrl: p2Img.thumbUrl,
      width: p2Img.width,
      height: p2Img.height,
      size: p2Img.size,
      gps: { lat: 45.58462, lng: 9.27428, acc: 10 },
      annotated: false,
      createdAt: now - 3600000 + 60000
    };

    await put('cantieri', c1);
    await put('cantieri', c2);
    await put('verbali', v1);
    await put('foto', f1);
    await put('foto', f2);
    await setMeta('seeded', true);
  }

  async function estimateStorage() {
    const fotos = await getAll('foto');
    const totalFotoBytes = fotos.reduce((sum, f) => sum + (f.size || 0), 0);
    let quota = null;
    let usage = null;
    if (navigator.storage && navigator.storage.estimate) {
      try {
        const est = await navigator.storage.estimate();
        quota = est.quota || null;
        usage = est.usage || null;
      } catch (_) {}
    }
    return { fotoCount: fotos.length, totalFotoBytes, quota, usage };
  }

  window.CL.db = {
    openDB,
    getAll,
    getById,
    put,
    del,
    getFotoByVerbale,
    deleteVerbaleCascade,
    deleteCantiereCascade,
    getMeta,
    setMeta,
    exportAllData,
    importAllData,
    clearAllData,
    seedIfEmpty,
    estimateStorage
  };
})();
