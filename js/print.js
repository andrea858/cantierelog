/* ==========================================================================
   CantiereLog — A4 Printable Verbale Renderer & Share Summary
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  function buildShareText(verbale, cantiere, fotos) {
    const u = window.CL.utils;
    const meteoObj = u.METEO_OPTIONS.find((m) => m.id === verbale.meteo);
    const lines = [
      `VERBALE ${verbale.numero || ''}: ${verbale.titolo || 'Sopralluogo'}`,
      `Cantiere: ${cantiere ? cantiere.nome : 'Non assegnato'}`,
      cantiere && cantiere.indirizzo ? `Indirizzo: ${cantiere.indirizzo}` : null,
      `Data/Ora: ${u.formatDateIT(verbale.data)} ${verbale.ora || ''}`,
      `Tipo: ${u.TIPO_LABELS[verbale.tipo] || verbale.tipo || 'Sopralluogo'}`,
      `Stato: ${u.STATUS_LABELS[verbale.stato] || verbale.stato}`,
      meteoObj ? `Meteo: ${meteoObj.label}${verbale.temperatura ? ' (' + verbale.temperatura + ')' : ''}` : null,
      verbale.presenti && verbale.presenti.length ? `Presenti: ${verbale.presenti.join(', ')}` : null,
      '',
      `NOTE E OSSERVAZIONI (${(verbale.note || []).length}):`
    ].filter((x) => x !== null);

    (verbale.note || []).forEach((n, idx) => {
      const linked = (fotos || [])
        .map((f, fi) => (f.noteId === n.id ? `Foto ${fi + 1}` : null))
        .filter(Boolean);
      lines.push(
        `${idx + 1}. [${n.categoria} · Priorità ${n.priorita}] ${n.testo}${linked.length ? ` (All.: ${linked.join(', ')})` : ''}`
      );
    });

    if (verbale.conclusioni) {
      lines.push('', 'CONCLUSIONI / SCADENZE:', verbale.conclusioni);
    }

    lines.push('', `Allegati fotografici: ${(fotos || []).length}`);
    return lines.join('\n');
  }

  function renderVerbaleSheetHTML(verbale, cantiere, fotos) {
    const u = window.CL.utils;
    const meteoObj = u.METEO_OPTIONS.find((m) => m.id === verbale.meteo);
    const noteIndexById = {};
    (verbale.note || []).forEach((n, i) => { noteIndexById[n.id] = i + 1; });

    const prioLabel = { alta: 'Alta / Urgente', media: 'Media', bassa: 'Bassa' };

    return `
      <article class="verbale-sheet" id="printable-verbale">
        <div class="sheet-header">
          <div>
            <div class="sheet-brand">CantiereLog · Verbale di Cantiere</div>
            <h1>${u.esc(verbale.titolo || 'Verbale di sopralluogo')}</h1>
            <div style="margin-top:4px; font-size:12.5px; color:#4B5560;">
              ${u.esc(u.TIPO_LABELS[verbale.tipo] || 'Sopralluogo tecnico')} &middot; Stato: <strong>${u.esc(u.STATUS_LABELS[verbale.stato] || verbale.stato)}</strong>
            </div>
          </div>
          <div class="sheet-num-box">
            <div style="font-size:10px; color:#6C7682; text-transform:uppercase;">N° Verbale</div>
            <div style="font-size:15px; font-weight:800;">${u.esc(verbale.numero || '—')}</div>
            <div style="font-size:11px; margin-top:2px;">${u.esc(u.formatDateIT(verbale.data))} ${u.esc(verbale.ora || '')}</div>
          </div>
        </div>

        <table class="sheet-meta-table">
          <tbody>
            <tr>
              <th>Cantiere</th>
              <td><strong>${u.esc(cantiere ? cantiere.nome : 'Non assegnato')}</strong>${cantiere && cantiere.codice ? ` <span style="color:#6C7682;">(${u.esc(cantiere.codice)})</span>` : ''}</td>
              <th>Committente</th>
              <td>${u.esc(cantiere && cantiere.committente ? cantiere.committente : '—')}</td>
            </tr>
            <tr>
              <th>Indirizzo</th>
              <td>${u.esc(cantiere && cantiere.indirizzo ? cantiere.indirizzo : '—')}</td>
              <th>Impresa</th>
              <td>${u.esc(cantiere && cantiere.impresa ? cantiere.impresa : '—')}</td>
            </tr>
            <tr>
              <th>Direttore Lavori</th>
              <td>${u.esc(cantiere && cantiere.direttoreLavori ? cantiere.direttoreLavori : '—')}</td>
              <th>Condizioni Meteo</th>
              <td>${meteoObj ? `${meteoObj.icon} ${u.esc(meteoObj.label)}` : '—'}${verbale.temperatura ? ` · ${u.esc(verbale.temperatura)}` : ''}</td>
            </tr>
            <tr>
              <th>Presenti</th>
              <td colspan="3">${verbale.presenti && verbale.presenti.length ? u.esc(verbale.presenti.join(' · ')) : '—'}</td>
            </tr>
          </tbody>
        </table>

        <div class="sheet-section-title">1. Note, Rilievi e Osservazioni (${(verbale.note || []).length})</div>
        ${
          (verbale.note || []).length === 0
            ? `<p style="color:#6C7682; font-style:italic;">Nessuna nota inserita in questo verbale.</p>`
            : (verbale.note || []).map((n, idx) => {
                const linkedNums = (fotos || [])
                  .map((f, fi) => (f.noteId === n.id ? `Foto ${fi + 1}` : null))
                  .filter(Boolean);
                return `
                  <div class="sheet-note-item prio-${u.esc(n.priorita || 'media')}">
                    <div class="sheet-note-meta">
                      <span>NOTA #${idx + 1}</span>
                      <span>&bull; ${u.esc(n.categoria || 'Osservazione')}</span>
                      <span>&bull; Priorità: ${u.esc(prioLabel[n.priorita] || n.priorita || 'Media')}</span>
                      ${linkedNums.length ? `<span>&bull; Allegati: ${u.esc(linkedNums.join(', '))}</span>` : ''}
                      ${n.createdAt ? `<span style="margin-left:auto; font-weight:400;">${u.esc(u.formatDateTimeIT(n.createdAt))}</span>` : ''}
                    </div>
                    <div class="sheet-note-body">${u.esc(n.testo)}</div>
                  </div>
                `;
              }).join('')
        }

        ${
          verbale.conclusioni
            ? `
              <div class="sheet-section-title">2. Conclusioni, Prescrizioni e Scadenze</div>
              <div style="white-space:pre-wrap; padding:8px 10px; border:1px solid #C9C4B8; border-radius:4px; background:#FAF9F6;">${u.esc(verbale.conclusioni)}</div>
            `
            : ''
        }

        <div class="sheet-section-title">${verbale.conclusioni ? '3' : '2'}. Documentazione Fotografica Allegata (${(fotos || []).length})</div>
        ${
          (fotos || []).length === 0
            ? `<p style="color:#6C7682; font-style:italic;">Nessuna fotografia allegata al verbale.</p>`
            : `
              <div class="sheet-photos-grid">
                ${(fotos || []).map((f, idx) => {
                  const linkedNoteNum = f.noteId ? noteIndexById[f.noteId] : null;
                  return `
                    <figure class="sheet-photo-box" style="margin:0;">
                      <img src="${f.dataUrl}" alt="Foto ${idx + 1}">
                      <figcaption class="sheet-photo-caption">
                        <strong>Foto ${idx + 1}${linkedNoteNum ? ` · Rif. Nota #${linkedNoteNum}` : ''}${f.annotated ? ' · [Annotata]' : ''}</strong>
                        <div>${u.esc(f.didascalia || 'Senza didascalia')}</div>
                        <div style="font-size:10px; color:#6C7682; margin-top:3px; font-family:monospace;">
                          ${u.esc(u.formatDateTimeIT(f.createdAt))}
                          ${f.gps ? ` · GPS ${f.gps.lat}, ${f.gps.lng}` : ''}
                        </div>
                      </figcaption>
                    </figure>
                  `;
                }).join('')}
              </div>
            `
        }

        <div class="sheet-signatures">
          <div class="sheet-sig-cell">
            <div class="sheet-sig-label">Direttore Lavori / Tecnico Redattore</div>
            <div class="sheet-sig-img">
              ${verbale.firmaDL && verbale.firmaDL.dataUrl ? `<img src="${verbale.firmaDL.dataUrl}" alt="Firma DL">` : `<span style="color:#999; font-size:11px;">Spazio firma</span>`}
            </div>
            <div style="font-size:11px; display:flex; justify-content:space-between;">
              <span>${u.esc(verbale.firmaDL ? verbale.firmaDL.nome : (cantiere && cantiere.direttoreLavori ? cantiere.direttoreLavori : ''))}</span>
              <span style="color:#6C7682;">${verbale.firmaDL ? u.esc(u.formatDateTimeIT(verbale.firmaDL.signedAt)) : ''}</span>
            </div>
          </div>

          <div class="sheet-sig-cell">
            <div class="sheet-sig-label">Impresa / Referente di Cantiere</div>
            <div class="sheet-sig-img">
              ${verbale.firmaImpresa && verbale.firmaImpresa.dataUrl ? `<img src="${verbale.firmaImpresa.dataUrl}" alt="Firma Impresa">` : `<span style="color:#999; font-size:11px;">Spazio firma</span>`}
            </div>
            <div style="font-size:11px; display:flex; justify-content:space-between;">
              <span>${u.esc(verbale.firmaImpresa ? verbale.firmaImpresa.nome : '')}</span>
              <span style="color:#6C7682;">${verbale.firmaImpresa ? u.esc(u.formatDateTimeIT(verbale.firmaImpresa.signedAt)) : ''}</span>
            </div>
          </div>
        </div>

        <div class="sheet-footer">
          <span>Generato con CantiereLog · ${u.esc(verbale.numero || '')}</span>
          <span>Emesso il ${u.esc(u.formatDateTimeIT(Date.now()))}</span>
        </div>
      </article>
    `;
  }

  async function shareVerbaleSummary(verbale, cantiere, fotos) {
    const u = window.CL.utils;
    const text = buildShareText(verbale, cantiere, fotos);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Verbale ${verbale.numero || ''} - ${verbale.titolo || ''}`,
          text
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      u.toast('Riepilogo verbale copiato negli appunti!', 'ok');
    } catch (_) {
      window.prompt('Copia il riepilogo del verbale:', text);
    }
  }

  window.CL.print = {
    buildShareText,
    renderVerbaleSheetHTML,
    shareVerbaleSummary
  };
})();
