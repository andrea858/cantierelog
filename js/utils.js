/* ==========================================================================
   CantiereLog — Utility Helpers (ID, Compression, GPS, Formatting, Seed)
   ========================================================================== */
(function () {
  window.CL = window.CL || {};

  const STATUS_LABELS = {
    bozza: 'Bozza',
    in_corso: 'In corso',
    completato: 'Completato',
    firmato: 'Firmato'
  };

  const TIPO_LABELS = {
    sopralluogo: 'Sopralluogo tecnico',
    sal: 'Stato avanzamento lavori',
    sicurezza: 'Verifica sicurezza',
    non_conformita: 'Contestazione / Non conformità',
    materiali: 'Accettazione materiali',
    consegna: 'Consegna / Collaudo'
  };

  const NOTE_CATEGORIES = [
    'Osservazione',
    'Non conformità',
    'Prescrizione',
    'Sicurezza',
    'Avanzamento',
    'Materiali',
    'Impianti'
  ];

  const METEO_OPTIONS = [
    { id: 'sereno', label: 'Sereno', icon: '☀' },
    { id: 'nuvoloso', label: 'Nuvoloso', icon: '☁' },
    { id: 'pioggia', label: 'Pioggia', icon: '🌧' },
    { id: 'vento', label: 'Ventoso', icon: '💨' },
    { id: 'neve', label: 'Neve', icon: '❄' }
  ];

  function uid(prefix = 'id') {
    if (window.crypto && crypto.randomUUID) {
      return `${prefix}_${crypto.randomUUID().slice(0, 12)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function nowTimeISO() {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function formatDateIT(isoDate) {
    if (!isoDate) return '—';
    const parts = isoDate.split('-');
    if (parts.length !== 3) return isoDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }

  function formatDateTimeIT(timestamp) {
    if (!timestamp) return '—';
    const d = new Date(timestamp);
    return d.toLocaleString('it-IT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatTimeIT(timestamp) {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleTimeString('it-IT', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function nextVerbaleNumber(existingVerbali) {
    const year = new Date().getFullYear();
    const prefix = `VS-${year}-`;
    let maxNum = 0;
    for (const v of existingVerbali || []) {
      if (v.numero && v.numero.startsWith(prefix)) {
        const n = parseInt(v.numero.slice(prefix.length), 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
    return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
  }

  function toast(message, type = 'info', duration = 2800) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  /**
   * Compress an image File/Blob/Canvas into JPEG dataURLs (full + thumbnail).
   */
  function compressImageSource(source, maxDim = 1600, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const processCanvas = (srcEl, srcW, srcH) => {
        try {
          let w = srcW;
          let h = srcH;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(srcEl, 0, 0, w, h);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);

          // Thumbnail
          const thumbMax = 360;
          let tw = w;
          let th = h;
          if (tw > thumbMax || th > thumbMax) {
            if (tw >= th) {
              th = Math.round((th * thumbMax) / tw);
              tw = thumbMax;
            } else {
              tw = Math.round((tw * thumbMax) / th);
              th = thumbMax;
            }
          }
          const tCanvas = document.createElement('canvas');
          tCanvas.width = tw;
          tCanvas.height = th;
          tCanvas.getContext('2d').drawImage(canvas, 0, 0, tw, th);
          const thumbUrl = tCanvas.toDataURL('image/jpeg', 0.7);

          const approxBytes = Math.round((dataUrl.length * 3) / 4);
          resolve({ dataUrl, thumbUrl, width: w, height: h, size: approxBytes });
        } catch (err) {
          reject(err);
        }
      };

      if (source instanceof HTMLCanvasElement) {
        processCanvas(source, source.width, source.height);
        return;
      }

      const url = typeof source === 'string' ? source : URL.createObjectURL(source);
      const img = new Image();
      img.onload = () => {
        if (typeof source !== 'string') URL.revokeObjectURL(url);
        processCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height);
      };
      img.onerror = (err) => {
        if (typeof source !== 'string') URL.revokeObjectURL(url);
        reject(err);
      };
      img.src = url;
    });
  }

  /**
   * Optional GPS reading with timeout; resolves null if unavailable or denied.
   */
  function getCurrentGPS(timeoutMs = 5000) {
    return new Promise((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          resolve({
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
            acc: Math.round(pos.coords.accuracy || 0)
          });
        },
        () => resolve(null),
        { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60000 }
      );
    });
  }

  function downloadFile(filename, content, mimeType = 'application/json') {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 200);
  }

  /**
   * Generate a clean illustrative sample site photo via Canvas (no external files).
   */
  function generateDemoSitePhoto(variant) {
    const c = document.createElement('canvas');
    c.width = 960;
    c.height = 720;
    const ctx = c.getContext('2d');

    if (variant === 'armatura') {
      // Concrete slab + rebar grid + subtle red callout circle
      ctx.fillStyle = '#C9C4BA';
      ctx.fillRect(0, 0, 960, 720);
      ctx.fillStyle = '#8FA9C2';
      ctx.fillRect(0, 0, 960, 210);
      // distant building silhouette
      ctx.fillStyle = '#6E7985';
      ctx.fillRect(60, 110, 190, 100);
      ctx.fillRect(720, 90, 180, 120);
      // concrete deck perspective
      ctx.fillStyle = '#A9A59B';
      ctx.fillRect(0, 210, 960, 510);
      // wood formwork border
      ctx.fillStyle = '#B07D4F';
      ctx.fillRect(0, 620, 960, 100);
      ctx.strokeStyle = '#7A5230';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, 620); ctx.lineTo(960, 620);
      ctx.moveTo(0, 670); ctx.lineTo(960, 670);
      ctx.stroke();

      // Rebar mesh
      ctx.strokeStyle = '#573628';
      ctx.lineWidth = 7;
      for (let x = 60; x <= 900; x += 84) {
        ctx.beginPath();
        ctx.moveTo(x, 220);
        ctx.lineTo(x + (x - 480) * 0.28, 620);
        ctx.stroke();
      }
      ctx.lineWidth = 6;
      for (let y = 260; y <= 600; y += 52) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(950, y);
        ctx.stroke();
      }
      // Highlight annotation
      ctx.strokeStyle = '#D92626';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(545, 420, 115, 78, -0.1, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(217,38,38,0.92)';
      ctx.fillRect(580, 290, 250, 48);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Distanziatori mancanti', 596, 323);
    } else {
      // Facade / scaffolding inspection illustration
      ctx.fillStyle = '#A8C3DC';
      ctx.fillRect(0, 0, 960, 720);
      // ground
      ctx.fillStyle = '#8F8B83';
      ctx.fillRect(0, 600, 960, 120);
      // building wall
      ctx.fillStyle = '#E6DFD3';
      ctx.fillRect(140, 90, 680, 510);
      ctx.strokeStyle = '#B8AEA0';
      ctx.lineWidth = 3;
      ctx.strokeRect(140, 90, 680, 510);
      // windows
      ctx.fillStyle = '#4B5E70';
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 3; col++) {
          ctx.fillRect(215 + col * 195, 150 + row * 145, 110, 92);
          ctx.strokeStyle = '#D9D2C5';
          ctx.lineWidth = 4;
          ctx.strokeRect(215 + col * 195, 150 + row * 145, 110, 92);
        }
      }
      // thermal insulation panels strip
      ctx.fillStyle = '#F0C799';
      ctx.fillRect(140, 430, 680, 170);
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#E6DFD3';
      for (let x = 140; x < 820; x += 68) {
        ctx.strokeStyle = '#B88D60';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, 430, 68, 85);
        ctx.strokeRect(x - 34, 515, 68, 85);
      }
      ctx.globalAlpha = 1;
      // scaffolding pipes
      ctx.strokeStyle = '#3B424A';
      ctx.lineWidth = 9;
      for (let x = 110; x <= 850; x += 246) {
        ctx.beginPath();
        ctx.moveTo(x, 60);
        ctx.lineTo(x, 600);
        ctx.stroke();
      }
      ctx.lineWidth = 7;
      for (let y = 140; y <= 560; y += 140) {
        ctx.beginPath();
        ctx.moveTo(95, y);
        ctx.lineTo(865, y);
        ctx.stroke();
      }
      // warning guardrail highlight
      ctx.fillStyle = 'rgba(29,122,76,0.92)';
      ctx.fillRect(200, 455, 290, 46);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 23px sans-serif';
      ctx.fillText('Posa cappotto OK (Piano 1)', 216, 486);
    }

    // Subtle stamp badge bottom left
    ctx.fillStyle = 'rgba(26,32,38,0.78)';
    ctx.fillRect(20, 660, 295, 38);
    ctx.fillStyle = '#F5F3EE';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('FOTO DI ESEMPIO · DEMO', 34, 685);

    const dataUrl = c.toDataURL('image/jpeg', 0.8);
    const tc = document.createElement('canvas');
    tc.width = 320;
    tc.height = 240;
    tc.getContext('2d').drawImage(c, 0, 0, 320, 240);
    const thumbUrl = tc.toDataURL('image/jpeg', 0.72);
    return {
      dataUrl,
      thumbUrl,
      width: 960,
      height: 720,
      size: Math.round((dataUrl.length * 3) / 4)
    };
  }

  window.CL.utils = {
    STATUS_LABELS,
    TIPO_LABELS,
    NOTE_CATEGORIES,
    METEO_OPTIONS,
    uid,
    esc,
    todayISO,
    nowTimeISO,
    formatDateIT,
    formatDateTimeIT,
    formatTimeIT,
    formatBytes,
    nextVerbaleNumber,
    toast,
    compressImageSource,
    getCurrentGPS,
    downloadFile,
    generateDemoSitePhoto
  };
})();
