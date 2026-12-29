/* ==========================================================================
   CantiereLog — Photo Annotation Canvas Editor
   Freehand pen, arrow, circle, rectangle, and text label with undo stack.
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  function openAnnotatorModal(photo, { onSave } = {}) {
    const u = window.CL.utils;
    const modalRoot = document.getElementById('modal-root');

    const COLORS = ['#E11D48', '#F59E0B', '#16A34A', '#2563EB', '#FFFFFF', '#111827'];
    let currentTool = 'pen'; // pen | arrow | circle | rect | text
    let currentColor = COLORS[0];
    let strokeScale = 1; // 1 | 1.8 | 2.6

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fullscreen';
    backdrop.innerHTML = `
      <div class="annotator-shell" role="dialog" aria-modal="true" aria-label="Annota foto">
        <div class="camera-topbar">
          <div>
            <div style="font-weight:800; font-size:15px;">Annota foto di cantiere</div>
            <div style="font-size:12px; color:rgba(255,255,255,0.7);">${u.esc(photo.didascalia || 'Evidenzia difetti, misure o punti critici')}</div>
          </div>
          <div class="camera-topbar-actions">
            <button type="button" class="btn btn-sm" id="ann-cancel" style="background:rgba(255,255,255,0.12); color:#fff; border-color:rgba(255,255,255,0.25);">Annulla</button>
            <button type="button" class="btn btn-sm btn-primary" id="ann-save">Salva modifica</button>
          </div>
        </div>

        <div class="annotator-stage">
          <canvas id="ann-canvas"></canvas>
        </div>

        <div class="annotator-toolbar">
          <div class="tool-group" id="ann-tools">
            <button type="button" class="tool-btn active" data-tool="pen">Penna</button>
            <button type="button" class="tool-btn" data-tool="arrow">Freccia</button>
            <button type="button" class="tool-btn" data-tool="circle">Cerchio</button>
            <button type="button" class="tool-btn" data-tool="rect">Rettangolo</button>
            <button type="button" class="tool-btn" data-tool="text">Testo</button>
          </div>

          <div class="tool-group" id="ann-colors">
            ${COLORS.map((c, idx) => `<button type="button" class="color-swatch ${idx === 0 ? 'active' : ''}" data-color="${c}" style="background:${c};" aria-label="Colore ${c}"></button>`).join('')}
          </div>

          <div class="tool-group">
            <button type="button" class="tool-btn" id="ann-size" title="Spessore tratto">Tratto: Medio</button>
            <button type="button" class="tool-btn" id="ann-undo">Annulla tratto</button>
            <button type="button" class="tool-btn" id="ann-reset">Ripristina</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.appendChild(backdrop);

    const canvas = backdrop.querySelector('#ann-canvas');
    const ctx = canvas.getContext('2d');
    const baseImg = new Image();
    let history = [];
    let drawing = false;
    let startPt = null;
    let snapshot = null;

    function baseLineWidth() {
      const ref = Math.max(canvas.width, canvas.height);
      return Math.max(4, Math.round((ref / 180) * strokeScale));
    }

    function pushHistory() {
      if (history.length > 25) history.shift();
      history.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    }

    function getPt(e) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    }

    function drawArrow(x1, y1, x2, y2, lw) {
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const head = lw * 4.2;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6));
      ctx.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6));
      ctx.closePath();
      ctx.fillStyle = currentColor;
      ctx.fill();
    }

    function drawTextBadge(pt, text) {
      const fontSize = Math.max(22, Math.round(canvas.width / 32 * (strokeScale * 0.78)));
      ctx.font = `bold ${fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      const metrics = ctx.measureText(text);
      const padX = Math.round(fontSize * 0.45);
      const padY = Math.round(fontSize * 0.3);
      const boxW = metrics.width + padX * 2;
      const boxH = fontSize + padY * 2;
      const bx = Math.min(Math.max(8, pt.x - padX), canvas.width - boxW - 8);
      const by = Math.min(Math.max(8, pt.y - fontSize - padY), canvas.height - boxH - 8);

      ctx.fillStyle = currentColor;
      ctx.fillRect(bx, by, boxW, boxH);
      const isLight = currentColor === '#FFFFFF' || currentColor === '#F59E0B';
      ctx.fillStyle = isLight ? '#111827' : '#FFFFFF';
      ctx.fillText(text, bx + padX, by + fontSize + Math.round(padY * 0.3));
    }

    baseImg.onload = () => {
      canvas.width = baseImg.naturalWidth || baseImg.width || 1200;
      canvas.height = baseImg.naturalHeight || baseImg.height || 900;
      ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
      history = [];
      pushHistory();
    };
    baseImg.src = photo.dataUrl;

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const pt = getPt(e);
      if (currentTool === 'text') {
        const label = window.prompt('Inserisci testo da applicare sulla foto:');
        if (label && label.trim()) {
          pushHistory();
          drawTextBadge(pt, label.trim());
        }
        return;
      }
      drawing = true;
      startPt = pt;
      snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      canvas.setPointerCapture(e.pointerId);
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = baseLineWidth();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (currentTool === 'pen') {
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y);
      }
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPt(e);
      const lw = baseLineWidth();
      ctx.strokeStyle = currentColor;
      ctx.lineWidth = lw;
      if (currentTool === 'pen') {
        ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      } else {
        ctx.putImageData(snapshot, 0, 0);
        if (currentTool === 'arrow') {
          drawArrow(startPt.x, startPt.y, pt.x, pt.y, lw);
        } else if (currentTool === 'rect') {
          ctx.strokeRect(startPt.x, startPt.y, pt.x - startPt.x, pt.y - startPt.y);
        } else if (currentTool === 'circle') {
          const rx = Math.abs(pt.x - startPt.x) / 2;
          const ry = Math.abs(pt.y - startPt.y) / 2;
          const cx = (startPt.x + pt.x) / 2;
          const cy = (startPt.y + pt.y) / 2;
          ctx.beginPath();
          ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });

    const finishStroke = () => {
      if (!drawing) return;
      drawing = false;
      if (snapshot) {
        if (history.length > 25) history.shift();
        history.push(snapshot);
        snapshot = null;
      }
    };
    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);

    // Toolbar controls
    backdrop.querySelectorAll('#ann-tools .tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        backdrop.querySelectorAll('#ann-tools .tool-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        currentTool = btn.dataset.tool;
      });
    });

    backdrop.querySelectorAll('#ann-colors .color-swatch').forEach((sw) => {
      sw.addEventListener('click', () => {
        backdrop.querySelectorAll('#ann-colors .color-swatch').forEach((s) => s.classList.remove('active'));
        sw.classList.add('active');
        currentColor = sw.dataset.color;
      });
    });

    const sizeBtn = backdrop.querySelector('#ann-size');
    const sizes = [
      { label: 'Fine', scale: 0.7 },
      { label: 'Medio', scale: 1.0 },
      { label: 'Spesso', scale: 1.75 }
    ];
    let sizeIdx = 1;
    sizeBtn.addEventListener('click', () => {
      sizeIdx = (sizeIdx + 1) % sizes.length;
      strokeScale = sizes[sizeIdx].scale;
      sizeBtn.textContent = `Tratto: ${sizes[sizeIdx].label}`;
    });

    backdrop.querySelector('#ann-undo').addEventListener('click', () => {
      if (history.length > 0) {
        const prev = history.pop();
        ctx.putImageData(prev, 0, 0);
      }
    });

    backdrop.querySelector('#ann-reset').addEventListener('click', () => {
      if (!window.confirm('Rimuovere tutte le annotazioni eseguite in questa sessione?')) return;
      ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
      history = [];
      pushHistory();
    });

    backdrop.querySelector('#ann-cancel').addEventListener('click', () => backdrop.remove());

    backdrop.querySelector('#ann-save').addEventListener('click', async () => {
      const compressed = await u.compressImageSource(canvas, 1600, 0.84);
      backdrop.remove();
      if (onSave) await onSave(compressed);
    });
  }

  window.CL.annotator = { openAnnotatorModal };
})();
