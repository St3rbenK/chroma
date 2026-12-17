// Chroma — color math utilities (ES module, used by popup & options).

export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const round = (n, digits = 0) => {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};

/* ---------------------------------- hex ---------------------------------- */

export function normalizeHex(input) {
  let h = String(input ?? '').trim().replace(/^#/, '');
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  if (h.length === 6) h += 'ff';
  if (h.length !== 8 || !/^[0-9a-f]{8}$/i.test(h)) return null;
  return `#${h.toLowerCase()}`;
}

export function hexToRgb(input) {
  const hex = normalizeHex(input);
  if (!hex) return null;
  const int = parseInt(hex.slice(1), 16);
  return {
    r: (int >>> 24) & 255,
    g: (int >>> 16) & 255,
    b: (int >>> 8) & 255,
    a: round((int & 255) / 255, 3),
  };
}

export function rgbToHex({ r, g, b, a = 1 }, { alpha = false } = {}) {
  const part = (v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  const base = `#${part(r)}${part(g)}${part(b)}`;
  if (alpha && a < 1) return base + part(a * 255);
  return base;
}

/* ----------------------------- rgb / hsl / misc ---------------------------- */

export function rgbToHsl({ r, g, b }) {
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

export function hslToRgb({ h, s, l }) {
  const hn = ((h % 360) + 360) % 360 / 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;
  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v, a: 1 };
  }
  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  const channel = (t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: Math.round(channel(hn + 1 / 3) * 255),
    g: Math.round(channel(hn) * 255),
    b: Math.round(channel(hn - 1 / 3) * 255),
    a: 1,
  };
}

export function rgbToCmyk({ r, g, b }) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: round(((1 - rn - k) / (1 - k)) * 100),
    m: round(((1 - gn - k) / (1 - k)) * 100),
    y: round(((1 - bn - k) / (1 - k)) * 100),
    k: round(k * 100),
  };
}

const srgbToLinear = (v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** sRGB -> OKLCH (CSS Color 4). */
export function rgbToOklch({ r, g, b }) {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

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

/* ------------------------------- formatting ------------------------------- */

export function formatColor(rgb, format = 'hex') {
  if (!rgb) return '';
  const { r, g, b, a = 1 } = rgb;
  const alpha = a < 1 ? ` / ${round(a, 2)}` : '';
  switch (format) {
    case 'hex':
      return rgbToHex(rgb, { alpha: true }).toUpperCase();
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
      const { c, m, y, k } = rgbToCmyk(rgb);
      return `cmyk(${c}% ${m}% ${y}% ${k}%)`;
    }
    default:
      return rgbToHex(rgb).toUpperCase();
  }
}

export const FORMATS = [
  { id: 'hex', label: 'HEX', key: '1' },
  { id: 'rgb', label: 'RGB', key: '2' },
  { id: 'hsl', label: 'HSL', key: '3' },
  { id: 'oklch', label: 'OKLCH', key: '4' },
  { id: 'cmyk', label: 'CMYK', key: '5' },
];

/* -------------------------------- contrast -------------------------------- */

export function relativeLuminance({ r, g, b }) {
  const [R, G, B] = [srgbToLinear(r), srgbToLinear(g), srgbToLinear(b)];
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastRatio(a, b) {
  if (!a || !b) return 1;
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function wcagGrade(ratio, large = false) {
  const aa = large ? 3 : 4.5;
  const aaa = large ? 4.5 : 7;
  if (ratio >= aaa) return 'AAA';
  if (ratio >= aa) return 'AA';
  return large && ratio >= 3 ? 'AA' : null;
}

export function isLight(rgb) {
  return relativeLuminance(rgb) > 0.42;
}

export function readableOn(rgb) {
  return isLight(rgb) ? '#09090b' : '#fafafa';
}

/* --------------------------- parsing CSS strings --------------------------- */

const NUM = /-?\d*\.?\d+%?/g;

function numTo255(raw) {
  if (raw.endsWith('%')) return (parseFloat(raw) / 100) * 255;
  return parseFloat(raw);
}

export function parseColorString(input) {
  const str = String(input ?? '').trim().toLowerCase();
  if (!str) return null;
  if (str === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (str.startsWith('#')) return hexToRgb(str);

  const fn = str.match(/^(rgba?|hsla?)\s*\(([^)]+)\)$/);
  if (!fn) return null;
  const parts = fn[2].replace(/\//g, ' ').match(NUM);
  if (!parts || parts.length < 3) return null;

  if (fn[1].startsWith('rgb')) {
    const alpha = parts[3] !== undefined
      ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]))
      : 1;
    return {
      r: clamp(Math.round(numTo255(parts[0])), 0, 255),
      g: clamp(Math.round(numTo255(parts[1])), 0, 255),
      b: clamp(Math.round(numTo255(parts[2])), 0, 255),
      a: clamp(round(alpha, 3), 0, 1),
    };
  }

  const h = parseFloat(parts[0]);
  const s = parseFloat(parts[1]);
  const l = parseFloat(parts[2]);
  const alpha = parts[3] !== undefined
    ? (parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]))
    : 1;
  const rgb = hslToRgb({ h, s, l });
  return { ...rgb, a: clamp(round(alpha, 3), 0, 1) };
}

let canvasCtx;
/**
 * Parses any CSS color the browser understands (oklch, color(display-p3), names…).
 * Needs a DOM. Returns null on unsupported strings.
 */
export function cssToRgb(input) {
  const str = String(input ?? '').trim();
  if (!str) return null;
  const fast = parseColorString(str);
  if (fast) return fast;
  if (typeof document === 'undefined') return null;

  if (!canvasCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    canvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  const ctx = canvasCtx;
  const sentinel = '#010203';
  ctx.fillStyle = sentinel;
  try {
    ctx.fillStyle = str;
  } catch {
    return null;
  }
  const resolved = String(ctx.fillStyle).toLowerCase();
  if (resolved === sentinel && !/^#010203$|rgb\(1,?\s*2,?\s*3\)/.test(str.toLowerCase())) return null;

  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = str;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return { r: data[0], g: data[1], b: data[2], a: round(data[3] / 255, 3) };
}
