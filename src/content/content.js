/* Chroma — content overlay: eyedropper magnifier, element inspector, page palette. */
(() => {
  if (window.__chromaContentLoaded) return;
  window.__chromaContentLoaded = true;

  const OVERLAY_ID = 'chroma-overlay-host';
  const TOAST_ID = 'chroma-toast-host';
  const DEFAULTS = { theme: 'dark', autoCopy: true, initialZoom: 12, format: 'hex' };

  let settings = { ...DEFAULTS };
  let theme = 'dark';
  let active = null;
  let toastTimer = 0;

  /** Localized string from _locales (falls back to the key). */
  const msg = (key, subs) => {
    try {
      return chrome.i18n.getMessage(key, subs) || key;
    } catch {
      return key;
    }
  };

  /* ------------------------------- color utils ------------------------------ */

  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const round = (n, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

  function hexToRgb(input) {
    let h = String(input || '').trim().replace(/^#/, '');
    if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
    if (h.length === 6) h += 'ff';
    if (h.length !== 8 || !/^[0-9a-f]{8}$/i.test(h)) return null;
    const int = parseInt(h, 16);
    return { r: (int >>> 24) & 255, g: (int >>> 16) & 255, b: (int >>> 8) & 255, a: round((int & 255) / 255, 3) };
  }

  function rgbToHex({ r, g, b, a = 1 }, alpha = false) {
    const p = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
    const base = `#${p(r)}${p(g)}${p(b)}`;
    return alpha && a < 1 ? base + p(a * 255) : base;
  }

  function hslToRgb({ h, s, l }) {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;
    if (sn === 0) {
      const v = Math.round(ln * 255);
      return { r: v, g: v, b: v, a: 1 };
    }
    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const ch = (t) => {
      let tt = t;
      if (tt < 0) tt += 1;
      if (tt > 1) tt -= 1;
      if (tt < 1 / 6) return p + (q - p) * 6 * tt;
      if (tt < 1 / 2) return q;
      if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
      return p;
    };
    return {
      r: Math.round(ch(hn + 1 / 3) * 255),
      g: Math.round(ch(hn) * 255),
      b: Math.round(ch(hn - 1 / 3) * 255),
      a: 1,
    };
  }

  function rgbToHsl({ r, g, b }) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
    }
    return { h: round(h), s: round(s * 100), l: round(l * 100) };
  }

  const lin = (v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };

  function rgbToOklch({ r, g, b }) {
    const lr = lin(r);
    const lg = lin(g);
    const lb = lin(b);
    const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
    const l_ = Math.cbrt(l);
    const m_ = Math.cbrt(m);
    const s_ = Math.cbrt(s);
    const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
    const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
    const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
    let h = (Math.atan2(B, A) * 180) / Math.PI;
    if (h < 0) h += 360;
    return { l: L, c: Math.hypot(A, B), h };
  }

  function formatColor(rgb, format = 'hex') {
    const { r, g, b, a = 1 } = rgb;
    const alpha = a < 1 ? ` / ${round(a, 2)}` : '';
    switch (format) {
      case 'rgb':
        return `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)}${alpha})`;
      case 'hsl': {
        const { h, s, l } = rgbToHsl(rgb);
        return `hsl(${h} ${s}% ${l}%${alpha})`;
      }
      case 'oklch': {
        const { l: L, c: C, h: H } = rgbToOklch(rgb);
        return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)}${alpha})`;
      }
      case 'cmyk': {
        const k = 1 - Math.max(r / 255, g / 255, b / 255);
        if (k >= 1) return 'cmyk(0% 0% 0% 100%)';
        return `cmyk(${round(((1 - r / 255 - k) / (1 - k)) * 100)}% ${round(
          ((1 - g / 255 - k) / (1 - k)) * 100,
        )}% ${round(((1 - b / 255 - k) / (1 - k)) * 100)}% ${round(k * 100)}%)`;
      }
      default:
        return rgbToHex(rgb, true).toUpperCase();
    }
  }

  const FORMATS = [
    { id: 'hex', label: 'HEX', key: '1' },
    { id: 'rgb', label: 'RGB', key: '2' },
    { id: 'hsl', label: 'HSL', key: '3' },
    { id: 'oklch', label: 'OKLCH', key: '4' },
    { id: 'cmyk', label: 'CMYK', key: '5' },
  ];

  let probeCtx;
  function parseAnyColor(input) {
    const str = String(input || '').trim();
    if (!str) return null;
    if (str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    if (str.startsWith('#')) return hexToRgb(str);
    const m = str.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
    if (m) {
      const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
      return { r: +m[1], g: +m[2], b: +m[3], a: round(a, 3) };
    }
    const h = str.match(/^hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i);
    if (h) {
      const a = h[4] === undefined ? 1 : h[4].endsWith('%') ? parseFloat(h[4]) / 100 : parseFloat(h[4]);
      return { ...hslToRgb({ h: +h[1], s: +h[2], l: +h[3] }), a: round(a, 3) };
    }
    try {
      if (!probeCtx) {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        probeCtx = canvas.getContext('2d', { willReadFrequently: true });
      }
      probeCtx.fillStyle = '#010203';
      probeCtx.fillStyle = str;
      if (String(probeCtx.fillStyle).toLowerCase() === '#010203' && !/^#010203$|rgb\(1, 2, 3\)/i.test(str)) return null;
      probeCtx.clearRect(0, 0, 1, 1);
      probeCtx.fillStyle = str;
      probeCtx.fillRect(0, 0, 1, 1);
      const d = probeCtx.getImageData(0, 0, 1, 1).data;
      return { r: d[0], g: d[1], b: d[2], a: round(d[3] / 255, 3) };
    } catch {
      return null;
    }
  }

  function opaqueHex(css) {
    const rgb = parseAnyColor(css);
    if (!rgb || rgb.a < 0.04) return null;
    return rgbToHex(rgb);
  }

  /* -------------------------------- platform -------------------------------- */

  function resolveTheme(mode) {
    if (mode === 'system') return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return mode === 'light' ? 'light' : 'dark';
  }

  async function loadSettings() {
    try {
      const data = await chrome.storage.local.get('chroma:settings');
      settings = { ...DEFAULTS, ...(data['chroma:settings'] || {}) };
    } catch {
      settings = { ...DEFAULTS };
    }
    theme = resolveTheme(settings.theme);
    return settings;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* fall through */
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      (document.body || document.documentElement).append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function report(color) {
    try {
      chrome.runtime.sendMessage({ type: 'CHROMA_RESULT', color: { ...color, at: Date.now() } });
    } catch {
      /* extension context may be gone */
    }
  }

  /* --------------------------------- overlay -------------------------------- */

  const BASE_CSS = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; }
    .chroma {
      --panel: #0c0c0e;
      --panel-border: rgba(255, 255, 255, .13);
      --text: #fafafa;
      --muted: #a1a1aa;
      --subtle: #71717a;
      --surface: rgba(255, 255, 255, .065);
      --stroke: rgba(255, 255, 255, .16);
      --shadow: 0 28px 70px -18px rgba(0, 0, 0, .75), 0 6px 18px rgba(0, 0, 0, .35);
      --font: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif;
      --mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      color-scheme: dark;
      font-family: var(--font);
      color: var(--text);
      font-size: 13px;
      line-height: 1.4;
      position: fixed;
      inset: 0;
      pointer-events: none;
    }
    .chroma[data-theme="light"] {
      --panel: #ffffff;
      --panel-border: rgba(9, 9, 11, .16);
      --text: #09090b;
      --muted: #52525b;
      --subtle: #71717a;
      --surface: rgba(9, 9, 11, .055);
      --stroke: rgba(9, 9, 11, .16);
      --shadow: 0 28px 70px -22px rgba(24, 24, 27, .3), 0 6px 18px rgba(24, 24, 27, .1);
      color-scheme: light;
    }
    .card {
      border: 1px solid var(--panel-border);
      border-radius: 12px;
      background: var(--panel);
      box-shadow: var(--shadow);
      pointer-events: auto;
      animation: chroma-in .14s ease-out;
    }
    @keyframes chroma-in { from { opacity: 0; transform: translateY(3px) scale(.985); } }
    .mono { font-family: var(--mono); font-variant-numeric: tabular-nums; }
    kbd {
      display: inline-flex; align-items: center; justify-content: center;
      min-width: 17px; height: 17px; padding: 0 4px;
      border: 1px solid var(--stroke); border-radius: 4px;
      background: var(--surface); color: var(--muted);
      font-family: var(--mono); font-size: 9px; line-height: 1;
    }
    .head { display: flex; align-items: center; gap: 7px; padding: 0 1px; }
    .head-title { font-size: 10px; font-weight: 500; letter-spacing: .07em; text-transform: uppercase; color: var(--muted); }
    .head .spacer { flex: 1; }
    .live-dot { width: 6px; height: 6px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 7px rgba(74, 222, 128, .7); }
    .subtle { color: var(--subtle); }
  `;

  function makeHost(pointerEvents) {
    document.getElementById(OVERLAY_ID)?.remove();
    const host = document.createElement('div');
    host.id = OVERLAY_ID;
    host.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;display:block!important;';
    host.style.pointerEvents = pointerEvents;
    (document.body || document.documentElement).append(host);
    const root = host.attachShadow({ mode: 'open' });
    return { host, root };
  }

  // Use constructable stylesheets when available so page CSP `style-src` rules
  // (which can block inline <style> tags) never strip the overlay styles.
  function styleShadow(root, css) {
    try {
      if ('adoptedStyleSheets' in ShadowRoot.prototype) {
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(css);
        root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
        return;
      }
    } catch {
      /* fall through to an inline style element */
    }
    const style = document.createElement('style');
    style.textContent = css;
    root.append(style);
  }

  function showToast(message, hex, withPrefix = true) {
    document.getElementById(TOAST_ID)?.remove();
    const host = document.createElement('div');
    host.id = TOAST_ID;
    host.style.cssText = 'position:fixed!important;left:50%!important;bottom:26px!important;transform:translateX(-50%)!important;z-index:2147483647!important;pointer-events:none!important;';
    const root = host.attachShadow({ mode: 'open' });
    const content = withPrefix
      ? `<span>${msg('ovCopied')}</span><span class="value">${message}</span>`
      : `<span>${message}</span>`;
    const toastCss = `
      :host { all: initial; }
      .toast {
        display: flex; align-items: center; gap: 8px;
        padding: 7px 12px; border-radius: 9px;
        border: 1px solid ${theme === 'light' ? 'rgba(9,9,11,.16)' : 'rgba(255,255,255,.14)'};
        background: ${theme === 'light' ? '#ffffff' : '#0e0e10'};
        color: ${theme === 'light' ? '#09090b' : '#fafafa'};
        box-shadow: 0 18px 44px -12px rgba(0,0,0,.55);
        font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        font-size: 12px; white-space: nowrap;
        animation: in .16s ease-out;
      }
      .swatch { width: 15px; height: 15px; border-radius: 4px; border: 1px solid rgba(255,255,255,.2); background: ${hex || 'transparent'}; }
      .check { width: 13px; height: 13px; stroke: #4ade80; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
      .value { font-family: ui-monospace, Menlo, monospace; color: ${theme === 'light' ? '#52525b' : '#a1a1aa'}; }
      @keyframes in { from { opacity: 0; transform: translateY(6px) scale(.98); } }
    `;
    root.innerHTML = `
      <div class="toast">
        <span class="swatch"></span>
        <svg class="check" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>
        ${content}
      </div>`;
    styleShadow(root, toastCss);
    document.documentElement.append(host);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => host.remove(), 1800);
  }

  function closeActive() {
    if (!active) return;
    try {
      active.cleanup();
    } catch {
      /* noop */
    }
    active = null;
    document.getElementById(OVERLAY_ID)?.remove();
    document.documentElement.style.cursor = '';
  }

  /* --------------------------------- picker --------------------------------- */

  function captureVisibleTab() {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage({ type: 'CHROMA_CAPTURE' }, (response) => {
          if (chrome.runtime.lastError) {
            resolve({ ok: false, error: chrome.runtime.lastError.message });
            return;
          }
          resolve(response || { ok: false });
        });
      } catch (err) {
        resolve({ ok: false, error: String(err) });
      }
    });
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image load failed'));
      img.src = src;
    });
  }

  async function startPicker(options = {}) {
    closeActive();
    document.getElementById(TOAST_ID)?.remove();
    await loadSettings();
    const shot = await captureVisibleTab();
    if (!shot.ok) {
      showToast(msg('ovCantCapture'), null, false);
      return;
    }
    let img;
    try {
      img = await loadImage(shot.dataUrl);
    } catch {
      showToast(msg('ovReadFailed'), null, false);
      return;
    }

    const zoomStart = clamp(Number(options.zoom || settings.initialZoom || 12), 4, 24);
    const pickerState = {
      zoom: zoomStart,
      point: { x: Math.round(innerWidth / 2), y: Math.round(innerHeight / 2) },
      color: { r: 255, g: 255, b: 255, a: 1 },
      hasPointer: false,
    };

    const { host, root } = makeHost('auto');
    host.style.cursor = 'crosshair';

    const pickerCss = `
      ${BASE_CSS}
      .mag {
        position: fixed; left: 0; top: 0; width: 244px;
        padding: 10px; border-radius: 12px;
      }
      .mag-head { display: flex; align-items: center; }
      .mag-canvas {
        display: block; width: 156px; height: 156px; margin: 8px auto 6px;
        border: 1px solid var(--panel-border); border-radius: 8px;
        background: #101013; image-rendering: pixelated; cursor: crosshair;
      }
      .coord-row {
        display: flex; align-items: center; justify-content: space-between;
        padding: 0 2px; color: var(--subtle);
        font-family: var(--mono); font-size: 9px; letter-spacing: .02em;
      }
      .zoom-pill {
        padding: 1px 5px; border: 1px solid var(--stroke); border-radius: 4px;
        background: var(--surface); color: var(--muted); font-size: 8.5px;
      }
      .fmt-list { display: flex; flex-direction: column; gap: 1px; margin-top: 6px; }
      .fmt-row {
        display: flex; align-items: center; gap: 6px; width: 100%; height: 24px;
        padding: 0 5px; border: 1px solid transparent; border-radius: 6px;
        background: transparent; color: var(--muted); text-align: left;
        font-family: var(--mono); cursor: pointer; transition: background .1s, color .1s;
      }
      .fmt-row:hover, .fmt-row.is-default { background: var(--surface); color: var(--text); }
      .fmt-name { width: 34px; flex: none; color: var(--subtle); font-size: 8.5px; letter-spacing: .05em; }
      .fmt-val {
        flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis;
        color: inherit; font-size: 9.5px; white-space: nowrap;
      }
      .fmt-key { min-width: 15px; height: 15px; font-size: 8px; opacity: .7; }
      .mag-hint {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        margin-top: 7px; padding-top: 7px; border-top: 1px solid var(--stroke);
        color: var(--subtle); font-size: 9px;
      }
      .mag-hint b { color: var(--muted); font-weight: 500; }
    `;
    root.innerHTML = `
      <div class="chroma" data-theme="${theme}">
        <div class="mag card" id="mag">
          <div class="head mag-head">
            <span class="live-dot"></span>
            <span class="head-title">${msg('ovEyedropper')}</span>
            <span class="spacer"></span>
            <kbd>Esc</kbd>
          </div>
          <canvas class="mag-canvas" id="mag-canvas" width="156" height="156"></canvas>
          <div class="coord-row">
            <span id="coord">—</span>
            <span class="zoom-pill" id="zoom">${pickerState.zoom}×</span>
          </div>
          <div class="fmt-list" id="fmt-list"></div>
          <div class="mag-hint"><span>${msg('ovMagHint')}</span><span class="mono">1–5</span></div>
        </div>
      </div>`;
    styleShadow(root, pickerCss);

    const mag = root.getElementById('mag');
    const canvas = root.getElementById('mag-canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const sampler = document.createElement('canvas');
    sampler.width = 1;
    sampler.height = 1;
    const samplerCtx = sampler.getContext('2d', { willReadFrequently: true });
    samplerCtx.imageSmoothingEnabled = false;
    const list = root.getElementById('fmt-list');
    const coordEl = root.getElementById('coord');
    const zoomEl = root.getElementById('zoom');
    const defaultFormat = settings.format || 'hex';

    const rows = new Map();
    for (const fmt of FORMATS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `fmt-row${fmt.id === defaultFormat ? ' is-default' : ''}`;
      btn.dataset.format = fmt.id;
      btn.innerHTML = `<kbd class="fmt-key">${fmt.key}</kbd><span class="fmt-name">${fmt.label}</span><span class="fmt-val mono"></span>`;
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        finish(fmt.id, true);
      });
      btn.addEventListener('pointermove', (event) => event.stopPropagation());
      list.append(btn);
      rows.set(fmt.id, btn.querySelector('.fmt-val'));
    }

    let raf = 0;
    let lastPointer = null;

    function sample(x, y) {
      const sx = img.width / innerWidth;
      const sy = img.height / innerHeight;
      const ix = clamp(Math.floor(x * sx), 0, img.width - 1);
      const iy = clamp(Math.floor(y * sy), 0, img.height - 1);
      samplerCtx.clearRect(0, 0, 1, 1);
      try {
        samplerCtx.drawImage(img, ix, iy, 1, 1, 0, 0, 1, 1);
        const d = samplerCtx.getImageData(0, 0, 1, 1).data;
        return { r: d[0], g: d[1], b: d[2], a: 1 };
      } catch {
        return { r: 0, g: 0, b: 0, a: 1 };
      }
    }

    function draw() {
      const { x, y } = pickerState.point;
      const sx = img.width / innerWidth;
      const sy = img.height / innerHeight;
      let cells = clamp(Math.round(156 / pickerState.zoom), 5, 39);
      if (cells % 2 === 0) cells += 1;
      const cs = 156;
      const stepX = cs / cells;

      const centerX = clamp(x * sx, 0, img.width - 1);
      const centerY = clamp(y * sy, 0, img.height - 1);
      const regionW = cells * sx;
      const regionH = cells * sy;
      let srcX = centerX - regionW / 2;
      let srcY = centerY - regionH / 2;
      srcX = clamp(srcX, 0, Math.max(0, img.width - regionW));
      srcY = clamp(srcY, 0, Math.max(0, img.height - regionH));

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cs, cs);
      ctx.imageSmoothingEnabled = false;
      try {
        ctx.drawImage(img, srcX, srcY, regionW, regionH, 0, 0, cs, cs);
      } catch {
        /* noop */
      }

      const color = sample(x, y);
      pickerState.color = color;
      const hex = rgbToHex(color);
      coordEl.textContent = `${Math.round(x)}, ${Math.round(y)}`;

      for (const fmt of FORMATS) {
        const valueEl = rows.get(fmt.id);
        if (valueEl) valueEl.textContent = formatColor(color, fmt.id);
      }

      ctx.strokeStyle = 'rgba(0,0,0,.22)';
      ctx.lineWidth = 1;
      for (let i = 1; i < cells; i += 1) {
        const at = Math.round(i * stepX) + 0.5;
        ctx.beginPath();
        ctx.moveTo(at, 0);
        ctx.lineTo(at, cs);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, at);
        ctx.lineTo(cs, at);
        ctx.stroke();
      }

      const cell = Math.floor(cells / 2) * stepX;
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(0,0,0,.75)';
      ctx.strokeRect(cell - 1, cell - 1, stepX + 2, stepX + 2);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(cell + 0.5, cell + 0.5, stepX - 1, stepX - 1);

      mag.dataset.hex = hex;
      zoomEl.textContent = `${pickerState.zoom}×`;
    }

    function positionCard(x, y) {
      const pad = 12;
      const gap = 20;
      const width = mag.offsetWidth;
      const height = mag.offsetHeight;
      let left = x + gap;
      let top = y + gap;
      if (left + width > innerWidth - pad) left = x - width - gap;
      if (top + height > innerHeight - pad) top = y - height - gap;
      left = clamp(left, pad, Math.max(pad, innerWidth - width - pad));
      top = clamp(top, pad, Math.max(pad, innerHeight - height - pad));
      mag.style.left = `${Math.round(left)}px`;
      mag.style.top = `${Math.round(top)}px`;
    }

    function update(x, y) {
      pickerState.point.x = clamp(x, 0, innerWidth - 1);
      pickerState.point.y = clamp(y, 0, innerHeight - 1);
      draw();
      positionCard(pickerState.point.x, pickerState.point.y);
    }

    function schedule(x, y) {
      lastPointer = { x, y };
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (lastPointer) update(lastPointer.x, lastPointer.y);
      });
    }

    function finish(formatId, explicit = false) {
      const value = formatColor(pickerState.color, formatId);
      const hex = rgbToHex(pickerState.color);
      const shouldCopy = explicit || settings.autoCopy;
      if (shouldCopy) copyText(value);
      report({ hex, value, format: formatId, source: 'picker' });
      closeActive();
      showToast(value, hex, shouldCopy);
    }

    function onPointerMove(event) {
      if (!pickerState.hasPointer) {
        pickerState.hasPointer = true;
        positionCard(event.clientX, event.clientY);
      }
      schedule(event.clientX, event.clientY);
    }

    function onClick(event) {
      if (event.target.closest?.('.fmt-row')) return;
      event.preventDefault();
      event.stopPropagation();
      finish(defaultFormat);
    }

    function onContextMenu(event) {
      event.preventDefault();
      closeActive();
    }

    function onWheel(event) {
      event.preventDefault();
      const delta = event.deltaY > 0 ? -1 : 1;
      pickerState.zoom = clamp(pickerState.zoom + delta, 4, 24);
      draw();
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeActive();
        return;
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        finish(defaultFormat);
        return;
      }
      const fmt = FORMATS.find((f) => f.key === event.key);
      if (fmt) {
        event.preventDefault();
        finish(fmt.id);
        return;
      }
      const nudge = event.shiftKey ? 10 : 1;
      let dx = 0;
      let dy = 0;
      if (event.key === 'ArrowLeft') dx = -nudge;
      else if (event.key === 'ArrowRight') dx = nudge;
      else if (event.key === 'ArrowUp') dy = -nudge;
      else if (event.key === 'ArrowDown') dy = nudge;
      if (dx || dy) {
        event.preventDefault();
        update(pickerState.point.x + dx, pickerState.point.y + dy);
      }
    }

    host.addEventListener('pointermove', onPointerMove);
    host.addEventListener('click', onClick);
    host.addEventListener('contextmenu', onContextMenu);
    host.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown, true);

    active = {
      cleanup() {
        host.removeEventListener('pointermove', onPointerMove);
        host.removeEventListener('click', onClick);
        host.removeEventListener('contextmenu', onContextMenu);
        host.removeEventListener('wheel', onWheel);
        window.removeEventListener('keydown', onKeyDown, true);
        cancelAnimationFrame(raf);
      },
    };

    // Initial position: center of the viewport, card offset to the right.
    mag.style.left = `${Math.round(innerWidth / 2 + 20)}px`;
    mag.style.top = `${Math.round(innerHeight / 2 + 20)}px`;
    update(pickerState.point.x, pickerState.point.y);
    positionCard(pickerState.point.x, pickerState.point.y);
  }

  /* -------------------------------- inspector -------------------------------- */

  function describeElement(el) {
    const tag = el.tagName ? el.tagName.toLowerCase() : 'node';
    const id = el.id ? `#${el.id}` : '';
    const classes = typeof el.className === 'string' ? el.className : el.getAttribute?.('class') || '';
    const cls = classes
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((c) => `.${c}`)
      .join('');
    const text = `${tag}${id}${cls}`;
    return text.length > 38 ? `${text.slice(0, 37)}…` : text;
  }

  function elementRows(el) {
    const cs = getComputedStyle(el);
    const rows = [];

    const gradient = cs.backgroundImage;
    if (gradient && gradient !== 'none' && gradient.includes('gradient(')) {
      rows.push({ kind: 'gradient', label: msg('gradient'), copy: gradient, gradient });
    }

    const bg = parseAnyColor(cs.backgroundColor);
    if (bg && bg.a > 0.04) {
      rows.push({ kind: 'bg', label: msg('background'), hex: rgbToHex(bg), css: cs.backgroundColor, copy: rgbToHex(bg, true).toUpperCase() });
    }

    const fg = parseAnyColor(cs.color);
    if (fg && fg.a > 0.04) {
      rows.push({ kind: 'text', label: msg('text'), hex: rgbToHex(fg), css: cs.color, copy: rgbToHex(fg, true).toUpperCase() });
    }

    const hasBorder = ['Top', 'Right', 'Bottom', 'Left'].some((side) => parseFloat(cs[`border${side}Width`]) > 0);
    if (hasBorder) {
      const bc = parseAnyColor(cs.borderTopColor);
      if (bc && bc.a > 0.04) {
        rows.push({ kind: 'border', label: msg('border'), hex: rgbToHex(bc), css: cs.borderTopColor, copy: rgbToHex(bc, true).toUpperCase() });
      }
    }

    return rows.slice(0, 4);
  }

  async function startInspector() {
    closeActive();
    document.getElementById(TOAST_ID)?.remove();
    await loadSettings();

    const { host, root } = makeHost('none');
    const previousCursor = document.documentElement.style.cursor;
    document.documentElement.style.cursor = 'crosshair';

    const inspectorCss = `
      ${BASE_CSS}
      .inspector { position: fixed; inset: 0; pointer-events: none; }
      .insp-outline {
        position: fixed; left: 0; top: 0; width: 0; height: 0; border-radius: 2px;
        box-shadow: 0 0 0 1px rgba(0,0,0,.75), 0 0 0 2px rgba(255,255,255,.9), inset 0 0 0 1px rgba(0,0,0,.4);
        pointer-events: none;
      }
      .insp-tag {
        position: fixed; max-width: 260px; padding: 2px 6px;
        border: 1px solid var(--panel-border); border-radius: 5px;
        background: var(--panel); color: var(--text);
        font-family: var(--mono); font-size: 9.5px; white-space: nowrap;
        overflow: hidden; text-overflow: ellipsis; pointer-events: none;
        box-shadow: 0 4px 10px rgba(0,0,0,.35);
      }
      .insp-card { position: fixed; width: 240px; padding: 8px; pointer-events: auto; }
      .insp-head { display: flex; align-items: center; gap: 6px; padding: 2px 3px 7px; border-bottom: 1px solid var(--stroke); }
      .insp-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-family: var(--mono); font-size: 10px; color: var(--text); }
      .insp-size { color: var(--subtle); font-family: var(--mono); font-size: 8.5px; white-space: nowrap; }
      .insp-rows { display: flex; flex-direction: column; gap: 1px; padding-top: 5px; }
      .insp-row {
        display: flex; align-items: center; gap: 7px; width: 100%; min-height: 29px;
        padding: 3px 4px; border: 0; border-radius: 6px; background: transparent;
        text-align: left; cursor: pointer; transition: background .1s;
      }
      .insp-row:hover { background: var(--surface); }
      .insp-swatch {
        width: 17px; height: 17px; flex: none; border-radius: 4px;
        border: 1px solid var(--stroke); background-size: cover; background-position: center;
      }
      .insp-label { width: 48px; flex: none; color: var(--subtle); font-size: 9.5px; }
      .insp-val {
        flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
        color: var(--text); font-family: var(--mono); font-size: 9.5px;
      }
      .insp-row .ico { width: 11px; height: 11px; flex: none; color: var(--subtle); opacity: .6; }
      .insp-row:hover .ico { opacity: 1; color: var(--text); }
      .insp-hint {
        margin-top: 6px; padding-top: 6px; border-top: 1px solid var(--stroke);
        color: var(--subtle); font-size: 9px; text-align: center;
      }
      .insp-empty { padding: 10px 4px 8px; color: var(--subtle); font-size: 10px; text-align: center; }
    `;
    root.innerHTML = `
      <div class="chroma" data-theme="${theme}">
        <div class="inspector">
          <div class="insp-outline" id="insp-outline"></div>
          <div class="insp-tag" id="insp-tag" hidden></div>
          <div class="insp-card card" id="insp-card">
            <div class="insp-head">
              <span class="insp-name" id="insp-name">—</span>
              <span class="insp-size" id="insp-size"></span>
              <kbd>Esc</kbd>
            </div>
            <div class="insp-rows" id="insp-rows"></div>
            <div class="insp-hint">${msg('ovInspectHint')}</div>
          </div>
        </div>
      </div>`;
    styleShadow(root, inspectorCss);

    const card = root.getElementById('insp-card');
    const outline = root.getElementById('insp-outline');
    const tag = root.getElementById('insp-tag');
    const nameEl = root.getElementById('insp-name');
    const sizeEl = root.getElementById('insp-size');
    const rowsEl = root.getElementById('insp-rows');

    let hovered = null;
    let currentRows = [];

    const copyIcon = '<svg class="ico" viewBox="0 0 24 24"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

    function positionCard(x, y) {
      const pad = 12;
      const gap = 16;
      const width = card.offsetWidth;
      const height = card.offsetHeight;
      let left = x + gap;
      let top = y + gap;
      if (left + width > innerWidth - pad) left = x - width - gap;
      if (top + height > innerHeight - pad) top = y - height - gap;
      left = clamp(left, pad, Math.max(pad, innerWidth - width - pad));
      top = clamp(top, pad, Math.max(pad, innerHeight - height - pad));
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(top)}px`;
    }

    function updateOutline(el) {
      const rect = el.getBoundingClientRect();
      outline.style.left = `${rect.left}px`;
      outline.style.top = `${rect.top}px`;
      outline.style.width = `${rect.width}px`;
      outline.style.height = `${rect.height}px`;

      const label = describeElement(el);
      tag.hidden = false;
      tag.textContent = `${label}  ${Math.round(rect.width)}×${Math.round(rect.height)}`;
      let tagTop = rect.top - 22;
      if (tagTop < 4) tagTop = rect.top + 4;
      tag.style.left = `${clamp(rect.left, 4, Math.max(4, innerWidth - tag.offsetWidth - 4))}px`;
      tag.style.top = `${tagTop}px`;
    }

    function copyRow(row, button) {
      copyText(row.copy);
      if (row.hex) report({ hex: row.hex, value: row.copy, format: 'hex', source: 'inspector' });
      const svg = button.querySelector('.ico');
      if (svg) {
        const old = svg.innerHTML;
        svg.innerHTML = '<path d="M20 6 9 17l-5-5"/>';
        svg.style.color = 'var(--text)';
        setTimeout(() => {
          svg.innerHTML = old;
          svg.style.color = '';
        }, 900);
      }
      showToast(row.hex ? row.hex.toUpperCase() : msg('ovGradientCss'), row.hex || null);
    }

    function renderRows(el) {
      currentRows = elementRows(el);
      rowsEl.innerHTML = '';
      if (!currentRows.length) {
        const empty = document.createElement('div');
        empty.className = 'insp-empty';
        empty.textContent = msg('ovNoColors');
        rowsEl.append(empty);
        return;
      }
      for (const row of currentRows) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'insp-row';
        btn.innerHTML = `<span class="insp-swatch"></span><span class="insp-label"></span><span class="insp-val"></span>${copyIcon}`;
        btn.querySelector('.insp-label').textContent = row.label;
        btn.querySelector('.insp-val').textContent = row.hex ? row.copy : 'gradiente';
        const swatch = btn.querySelector('.insp-swatch');
        if (row.gradient) swatch.style.backgroundImage = row.gradient;
        else if (row.css) swatch.style.background = row.css;
        btn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          copyRow(row, btn);
        });
        rowsEl.append(btn);
      }
    }

    function onMove(event) {
      if (event.composedPath().includes(host)) return;
      const el = document.elementFromPoint(event.clientX, event.clientY);
      if (!el || el === host || !el.tagName) return;
      if (el.id === OVERLAY_ID || el.closest?.(`#${OVERLAY_ID}`)) return;

      const changed = el !== hovered;
      hovered = el;
      if (changed) {
        nameEl.textContent = describeElement(el);
        const rect = el.getBoundingClientRect();
        sizeEl.textContent = `${Math.round(rect.width)}×${Math.round(rect.height)}`;
        renderRows(el);
      }
      updateOutline(el);
      positionCard(event.clientX, event.clientY);
    }

    function onScroll() {
      if (hovered && hovered.isConnected) updateOutline(hovered);
    }

    function onMouseDown(event) {
      if (event.composedPath().includes(host)) return;
      event.preventDefault();
      event.stopPropagation();
    }

    function onDocumentClick(event) {
      if (event.composedPath().includes(host)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const el = document.elementFromPoint(event.clientX, event.clientY);
      if (!el) return;
      const rows = elementRows(el);
      const row = rows.find((r) => r.kind === 'bg' && r.hex) || rows.find((r) => r.kind === 'text' && r.hex);
      if (row) {
        copyText(row.copy);
        report({ hex: row.hex, value: row.copy, format: 'hex', source: 'inspector' });
        showToast(row.hex.toUpperCase(), row.hex);
      } else {
        showToast(msg('ovNoBackground'), null);
      }
      closeActive();
    }

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeActive();
      }
    }

    document.addEventListener('pointermove', onMove, true);
    document.addEventListener('mousedown', onMouseDown, true);
    document.addEventListener('click', onDocumentClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('scroll', onScroll, true);

    active = {
      cleanup() {
        document.removeEventListener('pointermove', onMove, true);
        document.removeEventListener('mousedown', onMouseDown, true);
        document.removeEventListener('click', onDocumentClick, true);
        document.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('scroll', onScroll, true);
        document.documentElement.style.cursor = previousCursor;
      },
    };

    card.style.left = '16px';
    card.style.top = '16px';
  }

  /* --------------------------------- analyzer -------------------------------- */

  function collectInfo() {
    const bodyEl = document.body || document.documentElement;
    const bodyCs = getComputedStyle(bodyEl);
    const htmlCs = getComputedStyle(document.documentElement);
    const bg = opaqueHex(bodyCs.backgroundColor) || opaqueHex(htmlCs.backgroundColor) || '#ffffff';
    const fg = opaqueHex(bodyCs.color) || '#000000';

    let favicon = '';
    const link = document.querySelector(
      'link[rel~="icon"][href], link[rel="shortcut icon"][href], link[rel="apple-touch-icon"][href]',
    );
    if (link) {
      try {
        favicon = new URL(link.getAttribute('href'), location.href).href;
      } catch {
        favicon = '';
      }
    }

    return {
      title: document.title || location.host,
      url: location.href,
      host: location.host,
      favicon,
      bg,
      fg,
    };
  }

  function analyzePage() {
    const started = performance.now();
    const entries = new Map();
    let processed = 0;
    let truncated = false;

    const add = (css, area) => {
      const rgb = parseAnyColor(css);
      if (!rgb || rgb.a < 0.06) return;
      const hex = rgbToHex(rgb);
      const entry = entries.get(hex) || { hex, count: 0, area: 0 };
      entry.count += 1;
      entry.area += Math.max(0, area || 0);
      entries.set(hex, entry);
    };

    const nodes = document.querySelectorAll('body *');
    for (const el of nodes) {
      processed += 1;
      if (processed > 4000 || performance.now() - started > 1100) {
        truncated = true;
        break;
      }
      if (el.id === OVERLAY_ID) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      const visibleW = Math.max(0, Math.min(rect.right, innerWidth) - Math.max(rect.left, 0));
      const visibleH = Math.max(0, Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0));
      const area = visibleW * visibleH;
      if (area <= 0) continue;

      const cs = getComputedStyle(el);
      add(cs.backgroundColor, area);
      add(cs.color, Math.min(area, 6000) * 0.4);
      if (parseFloat(cs.borderTopWidth) > 0) add(cs.borderTopColor, Math.min(area, 1500) * 0.1);
    }

    const info = collectInfo();
    add(info.bg, innerWidth * innerHeight * 2);

    const max = Math.max(1, ...[...entries.values()].map((e) => e.count * 10 + Math.sqrt(e.area)));
    const colors = [...entries.values()]
      .map((e) => ({
        hex: e.hex,
        count: e.count,
        weight: round((e.count * 10 + Math.sqrt(e.area)) / max, 3),
      }))
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 24);

    return { info, colors, truncated };
  }

  /* -------------------------------- messaging -------------------------------- */

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (!message || typeof message.type !== 'string') return undefined;
    try {
      switch (message.type) {
        case 'CHROMA_PING':
          sendResponse({ ok: true });
          return undefined;
        case 'CHROMA_PICK':
          startPicker(message.options || {}).catch(() => showToast(msg('ovCantOpenPicker'), null, false));
          sendResponse({ ok: true });
          return undefined;
        case 'CHROMA_INSPECT':
          startInspector().catch(() => showToast(msg('ovCantOpenInspector'), null, false));
          sendResponse({ ok: true });
          return undefined;
        case 'CHROMA_ANALYZE':
          sendResponse(analyzePage());
          return undefined;
        case 'CHROMA_PAGE_INFO':
          sendResponse(collectInfo());
          return undefined;
        case 'CHROMA_CANCEL':
          closeActive();
          sendResponse({ ok: true });
          return undefined;
        default:
          return undefined;
      }
    } catch (error) {
      sendResponse({ error: String(error) });
      return undefined;
    }
  });
})();
