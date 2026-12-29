/* ==========================================================================
   CantiereLog — Touch/Mouse Signature Pad Modal
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  function openSignatureModal({ title = 'Firma', defaultName = '', onSave } = {}) {
    const u = window.CL.utils;
    const modalRoot = document.getElementById('modal-root');

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML = `
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="${u.esc(title)}">
        <div class="modal-header">
          <h3>${u.esc(title)}</h3>
          <button type="button" class="icon-btn no-border" id="sig-close" aria-label="Chiudi">&times;</button>
        </div>
        <div class="modal-body" style="display:flex; flex-direction:column; gap:12px;">
          <div class="field">
            <label for="sig-name">Nome e cognome / Qualifica firmatario</label>
            <input id="sig-name" type="text" value="${u.esc(defaultName)}" placeholder="es. Ing. Marco Ferri">
          </div>
          <div class="field">
            <label>Traccia la firma nello spazio qui sotto</label>
            <div class="sig-canvas-wrap">
              <canvas id="sig-canvas"></canvas>
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center;">
            <span style="font-size:12px; color:var(--ink-muted);">Usa dito, pennino o mouse</span>
            <button type="button" class="btn btn-sm" id="sig-clear">Pulisci</button>
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="sig-cancel">Annulla</button>
          <button type="button" class="btn btn-primary" id="sig-save">Applica firma</button>
        </div>
      </div>
    `;

    modalRoot.appendChild(backdrop);

    const canvas = backdrop.querySelector('#sig-canvas');
    const ctx = canvas.getContext('2d');
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(300, Math.floor(rect.width * ratio));
    canvas.height = Math.floor(210 * ratio);
    ctx.scale(ratio, ratio);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#141B24';
    ctx.lineWidth = 2.6;

    let drawing = false;
    let hasInk = false;
    let last = null;

    const getPt = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      drawing = true;
      hasInk = true;
      last = getPt(e);
      canvas.setPointerCapture(e.pointerId);
      ctx.beginPath();
      ctx.arc(last.x, last.y, 1.1, 0, Math.PI * 2);
      ctx.fillStyle = '#141B24';
      ctx.fill();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPt(e);
      const midX = (last.x + pt.x) / 2;
      const midY = (last.y + pt.y) / 2;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.quadraticCurveTo(last.x, last.y, midX, midY);
      ctx.stroke();
      last = pt;
    });

    const endDraw = () => { drawing = false; last = null; };
    canvas.addEventListener('pointerup', endDraw);
    canvas.addEventListener('pointercancel', endDraw);

    backdrop.querySelector('#sig-clear').addEventListener('click', () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasInk = false;
    });

    const close = () => backdrop.remove();
    backdrop.querySelector('#sig-close').addEventListener('click', close);
    backdrop.querySelector('#sig-cancel').addEventListener('click', close);

    backdrop.querySelector('#sig-save').addEventListener('click', async () => {
      if (!hasInk) {
        u.toast('Traccia prima una firma nel riquadro.', 'err');
        return;
      }
      const nome = backdrop.querySelector('#sig-name').value.trim();
      const dataUrl = canvas.toDataURL('image/png');
      close();
      if (onSave) {
        await onSave({
          nome: nome || defaultName || 'Firmatario',
          dataUrl,
          signedAt: Date.now()
        });
      }
    });
  }

  window.CL.signature = { openSignatureModal };
})();
