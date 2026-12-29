/* ==========================================================================
   CantiereLog — Live Camera Capture & Native Fallback
   Supports continuous multi-shot capture on site with grid, switch camera,
   optional GPS tagging, and automatic fallback to native file input.
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  let activeStream = null;
  let facingMode = 'environment';
  let showGrid = true;

  function stopStream() {
    if (activeStream) {
      activeStream.getTracks().forEach((t) => t.stop());
      activeStream = null;
    }
  }

  /**
   * Opens the fullscreen camera capture modal.
   * onCapture(photoData) is called for each captured photo ({ dataUrl, thumbUrl, width, height, size, gps }).
   * onClose(count) is called when the modal closes.
   */
  async function openCameraModal({ attachGps = false, verbaleLabel = '', onCapture, onClose } = {}) {
    const u = window.CL.utils;
    const modalRoot = document.getElementById('modal-root');
    const capturedThumbs = [];
    let closed = false;

    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop fullscreen';
    backdrop.innerHTML = `
      <div class="camera-shell" role="dialog" aria-modal="true" aria-label="Fotocamera cantiere">
        <div class="camera-topbar">
          <div>
            <div style="font-weight:800; font-size:15px;">Fotocamera cantiere</div>
            <div style="font-size:12px; color:rgba(255,255,255,0.7);">${u.esc(verbaleLabel || 'Scatto diretto')}</div>
          </div>
          <div class="camera-topbar-actions">
            <button type="button" class="cam-pill-btn ${showGrid ? 'active' : ''}" id="cam-btn-grid" title="Griglia inquadratura">Griglia</button>
            <button type="button" class="cam-pill-btn" id="cam-btn-switch" title="Cambia fotocamera">Gira</button>
            <button type="button" class="cam-pill-btn" id="cam-btn-close">Fine</button>
          </div>
        </div>

        <div class="camera-stage" id="cam-stage">
          <video id="cam-video" autoplay playsinline muted></video>
          <div class="camera-grid-overlay ${showGrid ? '' : 'hidden'}" id="cam-grid"></div>
          <div class="camera-flash" id="cam-flash"></div>
          <div class="camera-fallback hidden" id="cam-fallback">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="1.8">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
              <circle cx="12" cy="13" r="4"/>
            </svg>
            <h3 style="margin:12px 0 4px;">Fotocamera live non disponibile</h3>
            <p id="cam-fallback-msg">Il browser non consente lo stream diretto (ad es. permessi negati o assenza di fotocamera). Usa la fotocamera nativa o carica dalla galleria.</p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" id="cam-fb-native">Apri fotocamera nativa</button>
              <button type="button" class="btn" id="cam-fb-gallery" style="color:#1A2026;">Scegli da galleria</button>
            </div>
          </div>
        </div>

        <div class="camera-controls">
          <div class="cam-strip" id="cam-strip">
            <span style="font-size:12px; color:rgba(255,255,255,0.6);">0 foto</span>
          </div>
          <button type="button" class="shutter-btn" id="cam-btn-shutter" aria-label="Scatta foto"></button>
          <button type="button" class="cam-pill-btn" id="cam-btn-native-alt">Galleria</button>
        </div>
      </div>
    `;

    modalRoot.appendChild(backdrop);

    const videoEl = backdrop.querySelector('#cam-video');
    const gridEl = backdrop.querySelector('#cam-grid');
    const flashEl = backdrop.querySelector('#cam-flash');
    const fallbackEl = backdrop.querySelector('#cam-fallback');
    const fallbackMsg = backdrop.querySelector('#cam-fallback-msg');
    const shutterBtn = backdrop.querySelector('#cam-btn-shutter');
    const stripEl = backdrop.querySelector('#cam-strip');
    const gridBtn = backdrop.querySelector('#cam-btn-grid');
    const switchBtn = backdrop.querySelector('#cam-btn-switch');
    const closeBtn = backdrop.querySelector('#cam-btn-close');

    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === ' ' && !shutterBtn.disabled) {
        e.preventDefault();
        takeShot();
      }
    };

    function close() {
      if (closed) return;
      closed = true;
      window.removeEventListener('keydown', onKey);
      stopStream();
      backdrop.remove();
      if (onClose) onClose(capturedThumbs.length);
    }

    function updateStrip() {
      if (capturedThumbs.length === 0) {
        stripEl.innerHTML = `<span style="font-size:12px; color:rgba(255,255,255,0.6);">0 foto</span>`;
        return;
      }
      const last = capturedThumbs[capturedThumbs.length - 1];
      stripEl.innerHTML = `
        <img src="${last}" alt="Ultima foto">
        <span class="cam-count-pill">+${capturedThumbs.length}</span>
      `;
    }

    async function startStream() {
      stopStream();
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        videoEl.classList.add('hidden');
        gridEl.classList.add('hidden');
        fallbackEl.classList.remove('hidden');
        shutterBtn.disabled = true;
        shutterBtn.style.opacity = '0.35';
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1440 }
          },
          audio: false
        });
        videoEl.srcObject = activeStream;
        videoEl.classList.remove('hidden');
        fallbackEl.classList.add('hidden');
        gridEl.classList.toggle('hidden', !showGrid);
        shutterBtn.disabled = false;
        shutterBtn.style.opacity = '1';
      } catch (err) {
        videoEl.classList.add('hidden');
        gridEl.classList.add('hidden');
        fallbackEl.classList.remove('hidden');
        shutterBtn.disabled = true;
        shutterBtn.style.opacity = '0.35';
        if (err && err.name === 'NotAllowedError') {
          fallbackMsg.textContent = 'Permesso fotocamera negato. Puoi usare la fotocamera nativa del telefono o selezionare le immagini dalla galleria.';
        } else if (err && err.name === 'NotFoundError') {
          fallbackMsg.textContent = 'Nessuna fotocamera rilevata su questo dispositivo. Seleziona immagini dalla galleria.';
        } else {
          fallbackMsg.textContent = 'Impossibile avviare la fotocamera live (su smartphone serve HTTPS o localhost). Usa la fotocamera nativa o la galleria.';
        }
      }
    }

    async function takeShot() {
      if (!activeStream || !videoEl.videoWidth) return;
      flashEl.classList.add('pop');
      setTimeout(() => flashEl.classList.remove('pop'), 130);

      const canvas = document.createElement('canvas');
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      canvas.getContext('2d').drawImage(videoEl, 0, 0, canvas.width, canvas.height);

      const gpsPromise = attachGps ? u.getCurrentGPS(4000) : Promise.resolve(null);
      const [compressed, gps] = await Promise.all([
        u.compressImageSource(canvas, 1600, 0.82),
        gpsPromise
      ]);

      capturedThumbs.push(compressed.thumbUrl);
      updateStrip();
      u.toast('Foto acquisita e allegata', 'ok', 1600);
      if (onCapture) {
        await onCapture({ ...compressed, gps });
      }
    }

    gridBtn.addEventListener('click', () => {
      showGrid = !showGrid;
      gridBtn.classList.toggle('active', showGrid);
      gridEl.classList.toggle('hidden', !showGrid);
    });

    switchBtn.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startStream();
    });

    shutterBtn.addEventListener('click', takeShot);
    closeBtn.addEventListener('click', close);

    const triggerNative = () => {
      close();
      document.getElementById('input-camera-native').click();
    };
    const triggerGallery = () => {
      close();
      document.getElementById('input-gallery-files').click();
    };

    backdrop.querySelector('#cam-fb-native').addEventListener('click', triggerNative);
    backdrop.querySelector('#cam-fb-gallery').addEventListener('click', triggerGallery);
    backdrop.querySelector('#cam-btn-native-alt').addEventListener('click', triggerGallery);

    window.addEventListener('keydown', onKey);

    startStream();
  }

  window.CL.camera = { openCameraModal, stopStream };
})();
