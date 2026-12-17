import {
  FORMATS,
  formatColor,
  cssToRgb,
  rgbToHex,
  hexToRgb,
  hslToRgb,
  contrastRatio,
  wcagGrade,
} from '../shared/color.js';
import { mountIcons } from '../shared/icons.js';
import { t, plural, applyI18n } from '../shared/i18n.js';

mountIcons();

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const params = new URLSearchParams(location.search);
const PREVIEW = params.has('preview');
const PANEL = params.get('panel') === '1';
const TARGET_TAB_ID = Number(params.get('tabId')) || null;
const HAS_CHROME = typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);
if (PANEL) document.documentElement.classList.add('is-panel');

const DEFAULTS = {
  format: 'hex',
  theme: 'dark',
  autoCopy: true,
  autoSave: true,
  initialZoom: 12,
  iconAction: 'picker',
};

const STORE_KEYS = ['chroma:settings', 'chroma:colors', 'chroma:recent', 'chroma:last', 'chroma:gradient'];

const DEMO_INFO = {
  title: 'Dokploy — deploy anything',
  host: 'dokploy.com',
  url: 'https://dokploy.com',
  favicon: '',
  bg: '#09090b',
  fg: '#fafafa',
};

const DEMO_ANALYSIS = {
  info: DEMO_INFO,
  colors: [
    { hex: '#09090b', count: 148, weight: 1 },
    { hex: '#18181b', count: 96, weight: 0.72 },
    { hex: '#fafafa', count: 81, weight: 0.63 },
    { hex: '#a1a1aa', count: 57, weight: 0.44 },
    { hex: '#27272a', count: 49, weight: 0.38 },
    { hex: '#3b82f6', count: 22, weight: 0.2 },
  ],
};

const FALLBACK_FAVICON = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#18181b"/><circle cx="16" cy="16" r="7" fill="#3f3f46"/></svg>',
)}`;

const GRADIENT_PRESETS = [
  { name: t('presetSunset'), start: '#f97316', end: '#8b5cf6' },
  { name: t('presetOcean'), start: '#22d3ee', end: '#3b82f6' },
  { name: t('presetNeon'), start: '#a3e635', end: '#22d3ee' },
  { name: t('presetRose'), start: '#f43f5e', end: '#facc15' },
  { name: t('presetMint'), start: '#34d399', end: '#facc15' },
];

const state = {
  settings: { ...DEFAULTS },
  colors: [],
  recent: [],
  last: hexToRgb('#8b5cf6'),
  format: 'hex',
  tab: 'capture',
  tabId: null,
  targetTabId: TARGET_TAB_ID,
  pageInfo: null,
  pageRestricted: false,
  restrictedUrl: '',
  analysis: null,
  analysisLoading: false,
  confirmClear: false,
  gradient: { start: '#f97316', end: '#8b5cf6', angle: 135, type: 'linear' },
};

/* --------------------------------- helpers -------------------------------- */

const cap = (hex) => String(hex || '').toUpperCase();
const currentHex = () => rgbToHex(state.last || { r: 0, g: 0, b: 0 });
const currentValue = () => formatColor(state.last, state.format);

function icon(id, cls = 'ico ico-sm') {
  return `<svg class="${cls}"><use href="#${id}"></use></svg>`;
}

function toast(message, tone = 'success', { swatch = '', duration = 1900 } = {}) {
  const stack = $('#toasts');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  const iconId = tone === 'error' ? 'i-alert' : tone === 'info' ? 'i-info' : 'i-check';
  const iconClass = tone === 'error' ? 'ico ico-sm toast-icon' : 'ico ico-sm toast-icon';
  el.innerHTML = `
    ${swatch ? `<span class="swatch-dot" style="background:${swatch}"></span>` : ''}
    <svg class="${iconClass}" style="${tone === 'error' ? 'color:var(--danger)' : tone === 'info' ? 'color:var(--muted)' : ''}"><use href="#${iconId}"></use></svg>
    <span>${message}</span>`;
  stack.append(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 180);
  }, duration);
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
    area.style.cssText = 'position:fixed;top:-1000px;opacity:0;';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

async function copyValue(text, { swatch = '', label = '' } = {}) {
  const ok = await copyText(text);
  if (ok) {
    const preview = text.length <= 52 ? ` <span class="mono" style="color:var(--muted)">${text}</span>` : '';
    toast(`${label || t('copied')}${preview}`, 'success', { swatch });
  } else {
    toast(t('copyFailed'), 'error');
  }
  return ok;
}

async function readStore() {
  if (!HAS_CHROME) {
    return {
      settings: { ...DEFAULTS },
      colors: ['#f97316', '#8b5cf6', '#22d3ee', '#f43f5e', '#4ade80', '#facc15', '#0ea5e9', '#e11d48', '#a3e635'],
      recent: ['#8b5cf6', '#f97316', '#22d3ee', '#f43f5e', '#4ade80', '#facc15'],
      last: '#8b5cf6',
      gradient: null,
    };
  }
  const data = await chrome.storage.local.get(STORE_KEYS);
  return {
    settings: { ...DEFAULTS, ...(data['chroma:settings'] || {}) },
    colors: Array.isArray(data['chroma:colors']) ? data['chroma:colors'] : [],
    recent: Array.isArray(data['chroma:recent']) ? data['chroma:recent'] : [],
    last: data['chroma:last'] || '#8b5cf6',
    gradient: data['chroma:gradient'] || null,
  };
}

function persist(key, value) {
  if (!HAS_CHROME) return;
  chrome.storage.local.set({ [key]: value }).catch(() => {});
}

function saveSettings(patch = {}) {
  state.settings = { ...state.settings, ...patch };
  persist('chroma:settings', state.settings);
}

function saveColors() {
  persist('chroma:colors', state.colors);
}

function saveGradient() {
  persist('chroma:gradient', state.gradient);
}

function resolveTheme(mode) {
  if (mode === 'system') {
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return mode === 'light' ? 'light' : 'dark';
}

function applyTheme() {
  document.documentElement.dataset.theme = resolveTheme(state.settings.theme);
}

/* ---------------------------------- init ---------------------------------- */

async function init() {
  applyI18n();
  const stored = await readStore();
  state.settings = stored.settings;
  state.colors = stored.colors.map((hex) => rgbToHex(hexToRgb(hex))).filter(Boolean);
  state.recent = stored.recent.map((hex) => rgbToHex(hexToRgb(hex))).filter(Boolean);
  state.last = hexToRgb(stored.last) || hexToRgb('#8b5cf6');
  state.format = FORMATS.some((f) => f.id === state.settings.format) ? state.settings.format : 'hex';
  if (stored.gradient) state.gradient = { ...state.gradient, ...stored.gradient };

  if (PREVIEW) {
    state.analysis = DEMO_ANALYSIS;
    state.pageInfo = DEMO_INFO;
  }

  if (HAS_CHROME) {
    try {
      $('#version-badge').textContent = `v${chrome.runtime.getManifest().version}`;
    } catch {
      /* noop */
    }
  } else if (PREVIEW) {
    $('#version-badge').textContent = 'v1.1.1';
  }

  applyTheme();
  applyPlatformHints();
  renderFormats();
  renderCurrent();
  renderRecents();
  renderPalette();
  renderGradient();
  renderPresets();
  renderPageInfo();
  renderAnalysis();
  bindEvents();
  requestPageInfo();
  watchStorage();
  watchSystemTheme();

  // Toolbar icon opens this popup; when the icon action is "Eyedropper + panel",
  // start the eyedropper on the active page while the popup stays visible.
  if (!PANEL && HAS_CHROME && state.settings.iconAction !== 'panel') {
    setTimeout(() => startFromIcon(), 40);
  }
}

async function startFromIcon() {
  const tab = await getActiveTab();
  if (!tab || isRestricted(tab.url)) return;
  try {
    await ensureContent(tab.id);
    await chrome.tabs.sendMessage(tab.id, {
      type: 'CHROMA_PICK',
      options: {
        format: state.format,
        zoom: state.settings.initialZoom,
        autoCopy: state.settings.autoCopy,
      },
    });
  } catch {
    /* restricted page */
  }
}

function watchSystemTheme() {
  const media = window.matchMedia('(prefers-color-scheme: light)');
  media.addEventListener('change', () => {
    if (state.settings.theme === 'system') applyTheme();
  });
}

function watchStorage() {
  if (!HAS_CHROME) return;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes['chroma:colors']) {
      state.colors = (changes['chroma:colors'].newValue || []).map((hex) => rgbToHex(hexToRgb(hex))).filter(Boolean);
      renderPalette();
      renderCurrent();
    }
    if (changes['chroma:recent']) {
      state.recent = (changes['chroma:recent'].newValue || []).map((hex) => rgbToHex(hexToRgb(hex))).filter(Boolean);
      renderRecents();
    }
    if (changes['chroma:last'] && changes['chroma:last'].newValue) {
      const rgb = hexToRgb(changes['chroma:last'].newValue);
      if (rgb) {
        state.last = rgb;
        renderCurrent();
      }
    }
    if (changes['chroma:settings']) {
      state.settings = { ...DEFAULTS, ...(changes['chroma:settings'].newValue || {}) };
      state.format = FORMATS.some((f) => f.id === state.settings.format) ? state.settings.format : state.format;
      applyTheme();
      renderFormats();
      renderCurrent();
    }
    if (changes['chroma:gradient'] && changes['chroma:gradient'].newValue) {
      state.gradient = { ...state.gradient, ...changes['chroma:gradient'].newValue };
      renderGradient();
    }
  });
}

/* --------------------------------- current -------------------------------- */

function renderFormats() {
  const wrap = $('#format-segmented');
  if (!wrap) return;
  wrap.innerHTML = '';
  for (const fmt of FORMATS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.format = fmt.id;
    btn.textContent = fmt.label;
    btn.title = t('formatTitle', [fmt.label, fmt.key]);
    btn.setAttribute('aria-pressed', String(fmt.id === state.format));
    if (fmt.id === state.format) btn.classList.add('is-active');
    btn.addEventListener('click', () => setFormat(fmt.id));
    wrap.append(btn);
  }
}

function setFormat(format) {
  if (!FORMATS.some((f) => f.id === format)) return;
  state.format = format;
  saveSettings({ format });
  renderFormats();
  renderCurrent();
}

function renderCurrent() {
  const rgb = state.last || { r: 0, g: 0, b: 0 };
  const hex = currentHex();
  $('#current-swatch-fill').style.background = hex;
  $('#current-swatch').title = t('copyHex', cap(hex));

  const value = currentValue();
  const valueEl = $('#current-value');
  valueEl.textContent = value;
  valueEl.style.fontSize = value.length > 24 ? '14px' : value.length > 17 ? '16px' : '19px';
  $('#current-sub').textContent = `${formatColor(rgb, 'rgb')} · ${formatColor(rgb, 'hsl')}`;

  const saved = state.colors.includes(hex);
  const saveBtn = $('#btn-save-current');
  saveBtn.disabled = saved;
  saveBtn.classList.toggle('is-saved', saved);
  saveBtn.title = saved ? t('savedToPalette') : t('saveToPalette');
  saveBtn.setAttribute('aria-label', saveBtn.title);
  saveBtn.innerHTML = `<svg class="ico ico-sm"><use href="#${saved ? 'i-check' : 'i-bookmark-plus'}"></use></svg>`;

  for (const [id, target] of [
    ['dark', { r: 0, g: 0, b: 0 }],
    ['light', { r: 255, g: 255, b: 255 }],
  ]) {
    const ratio = contrastRatio(rgb, target);
    const grade = wcagGrade(ratio);
    $(`#contrast-${id}`).textContent = `${ratio.toFixed(2)}:1`;
    const badge = $(`#grade-${id}`);
    badge.textContent = grade || '—';
    badge.className = `badge${grade ? ' badge-success' : ''}`;
  }
}

function setCurrent(hex, { persistLast = true } = {}) {
  const rgb = hexToRgb(hex);
  if (!rgb) return;
  state.last = rgb;
  if (persistLast) persist('chroma:last', rgbToHex(rgb));
  renderCurrent();
}

/* --------------------------------- palette -------------------------------- */

function addColor(input, { silent = false } = {}) {
  const rgb = cssToRgb(input);
  if (!rgb) return false;
  const hex = rgbToHex(rgb);
  const exists = state.colors.includes(hex);
  state.colors = [hex, ...state.colors.filter((c) => c !== hex)].slice(0, 64);
  saveColors();
  renderPalette();
  renderCurrent();
  if (!silent) {
    toast(exists ? t('colorMovedTop') : t('colorAdded'), 'success', { swatch: hex });
  }
  return !exists;
}

function removeColor(hex) {
  state.colors = state.colors.filter((c) => c !== hex);
  saveColors();
  renderPalette();
  renderCurrent();
  toast(t('colorRemoved'), 'info');
}

function paletteCss() {
  const lines = state.colors.map((hex, i) => `  --chroma-${i + 1}: ${cap(hex)};`);
  return `/* Chroma palette */\n:root {\n${lines.join('\n')}\n}\n`;
}

function renderPalette() {
  const grid = $('#palette-grid');
  const empty = $('#palette-empty');
  const count = state.colors.length;
  grid.innerHTML = '';

  for (const hex of state.colors) {
    const tile = document.createElement('div');
    tile.className = 'swatch-tile';
    tile.tabIndex = 0;
    tile.setAttribute('role', 'button');
    tile.setAttribute('aria-label', t('copyHex', cap(hex)));
    tile.innerHTML = `
      <span class="tile-color" style="background:${hex}"></span>
      <div class="tile-actions">
        <button type="button" data-act="copy" title="${t('copy')}">${icon('i-copy', 'ico')}</button>
        <button type="button" data-act="remove" class="is-danger" title="${t('remove')}">${icon('i-trash', 'ico')}</button>
      </div>`;
    tile.addEventListener('click', (event) => {
      const btn = event.target.closest('button');
      if (btn) {
        event.stopPropagation();
        if (btn.dataset.act === 'copy') copyHex(hex);
        else if (btn.dataset.act === 'remove') removeColor(hex);
        return;
      }
      copyHex(hex);
    });
    tile.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        copyHex(hex);
      }
    });
    grid.append(tile);
  }

  grid.hidden = count === 0;
  empty.hidden = count > 0;
  $('#palette-count').textContent = plural(count, 'colorsOne', 'colorsMany');
  $('#tab-palette-count').textContent = String(count);
  $('#tab-palette-count').classList.toggle('has-count', count > 0);
}

function copyHex(hex) {
  setCurrent(hex);
  const value = formatColor(hexToRgb(hex), state.format);
  copyValue(value, { swatch: hex });
}

function renderRecents() {
  const strip = $('#recent-strip');
  const empty = $('#recent-empty');
  strip.innerHTML = '';
  for (const hex of state.recent.slice(0, 10)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-swatch';
    btn.style.background = hex;
    btn.title = t('copyHex', cap(hex));
    btn.setAttribute('aria-label', t('copyHex', cap(hex)));
    btn.addEventListener('click', () => copyHex(hex));
    strip.append(btn);
  }
  const has = state.recent.length > 0;
  strip.hidden = !has;
  empty.hidden = has;
  renderPaletteRecents();
}

function renderPaletteRecents() {
  const strip = $('#palette-recent-strip');
  const empty = $('#palette-recent-empty');
  if (!strip || !empty) return;
  strip.innerHTML = '';
  for (const hex of state.recent.slice(0, 12)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-swatch';
    btn.style.background = hex;
    btn.title = t('saveHexToPalette', cap(hex));
    btn.setAttribute('aria-label', t('saveHexToPalette', cap(hex)));
    btn.addEventListener('click', () => addColor(hex));
    strip.append(btn);
  }
  const has = state.recent.length > 0;
  strip.hidden = !has;
  empty.hidden = has;
}

/* ---------------------------------- tabs ---------------------------------- */

function activateTab(name) {
  state.tab = name;
  $$('.tab').forEach((btn) => {
    const active = btn.dataset.tab === name;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
    btn.tabIndex = active ? 0 : -1;
  });
  $$('.pane').forEach((pane) => {
    const active = pane.id === `pane-${name}`;
    pane.classList.toggle('is-active', active);
    pane.hidden = !active;
  });
}

/* ------------------------------- capture flow ------------------------------ */

function isExtensionUrl(url) {
  if (!HAS_CHROME || !url) return false;
  return String(url).startsWith(chrome.runtime.getURL(''));
}

async function getActiveTab() {
  if (!HAS_CHROME) return null;
  if (state.targetTabId) {
    try {
      const tab = await chrome.tabs.get(state.targetTabId);
      if (tab) return tab;
    } catch {
      /* aba fechada — tenta a aba ativa */
    }
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && !isExtensionUrl(tab.url)) return tab;
  } catch {
    /* noop */
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, windowType: 'normal' });
    return tab || null;
  } catch {
    return null;
  }
}

function isRestricted(url) {
  return !url || !/^(https?|file):/i.test(url);
}

async function focusTab(tab) {
  if (!tab || !HAS_CHROME) return;
  try {
    if (tab.windowId) await chrome.windows.update(tab.windowId, { focused: true });
    await chrome.tabs.update(tab.id, { active: true });
  } catch {
    /* noop */
  }
}

async function ensureContent(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'CHROMA_PING' });
    if (res?.ok) return true;
  } catch {
    /* not injected yet */
  }
  await chrome.scripting.executeScript({ target: { tabId }, files: ['src/content/content.js'] });
  await new Promise((resolve) => setTimeout(resolve, 40));
  return true;
}

async function startCapture(mode) {
  if (!HAS_CHROME) {
    toast(t('openAsExtension'), 'info');
    return;
  }
  const tab = await getActiveTab();
  if (!tab || isRestricted(tab.url)) {
    toast(t(isFileUrl(tab?.url) ? 'fileAccessToast' : 'pageCantCapture'), 'error');
    return;
  }
  try {
    await ensureContent(tab.id);
    await chrome.tabs.sendMessage(tab.id, {
      type: mode === 'inspect' ? 'CHROMA_INSPECT' : 'CHROMA_PICK',
      options: {
        format: state.format,
        zoom: state.settings.initialZoom,
        autoCopy: state.settings.autoCopy,
      },
    });
    focusTab(tab);
    if (!PANEL) setTimeout(() => window.close(), 80);
  } catch {
    toast(t('cantStartHere'), 'error');
  }
}

/* -------------------------------- page info -------------------------------- */

async function requestPageInfo() {
  if (PREVIEW || !HAS_CHROME) {
    renderPageInfo();
    return;
  }
  const tab = await getActiveTab();
  if (!tab || isRestricted(tab.url)) {
    state.pageRestricted = true;
    state.restrictedUrl = tab?.url || '';
    renderPageInfo();
    return;
  }
  state.tabId = tab.id;
  state.restrictedUrl = '';
  try {
    await ensureContent(tab.id);
    const info = await chrome.tabs.sendMessage(tab.id, { type: 'CHROMA_PAGE_INFO' });
    if (info && info.host) {
      state.pageInfo = info;
      state.pageRestricted = false;
    }
  } catch {
    state.pageRestricted = true;
    state.restrictedUrl = tab.url || '';
  }
  renderPageInfo();
}

function isFileUrl(url) {
  return /^file:/i.test(String(url || ''));
}

function renderPageInfo() {
  const restricted = state.pageRestricted;
  const fileRestricted = restricted && isFileUrl(state.restrictedUrl);
  $('#page-restricted').hidden = !restricted;
  $('#page-ready').hidden = restricted;
  $('#restricted-banner').hidden = !restricted;
  const bannerText = $('#restricted-banner-text');
  if (bannerText) bannerText.textContent = t(fileRestricted ? 'restrictedBannerFile' : 'restrictedBanner');
  const restrictedBody = $('#page-restricted-body');
  if (restrictedBody) restrictedBody.textContent = t(fileRestricted ? 'pageNotAccessibleFileBody' : 'pageNotAccessibleBody');
  const tipCard = $('.tip-card');
  if (tipCard) tipCard.hidden = restricted;
  for (const sel of ['#btn-pick', '#btn-inspect', '#btn-analyze-shortcut']) {
    const btn = $(sel);
    if (btn) btn.disabled = restricted;
  }
  if (restricted) {
    $('#page-title').textContent = t('pageNotAccessible');
    $('#page-host').textContent = 'chrome://';
    $('#page-favicon').src = FALLBACK_FAVICON;
    $('#page-base-colors').hidden = true;
    return;
  }
  const info = state.pageInfo || (PREVIEW ? DEMO_INFO : { title: t('loading'), host: '', favicon: '' });
  $('#page-title').textContent = info.title || info.host || t('pageFallback');
  $('#page-host').textContent = info.host || '';
  const img = $('#page-favicon');
  img.src = info.favicon || FALLBACK_FAVICON;
  img.onerror = () => {
    img.onerror = null;
    img.src = FALLBACK_FAVICON;
  };
  renderBaseColors(info);
}

function renderBaseColors(info) {
  const wrap = $('#page-base-colors');
  if (!wrap) return;
  wrap.innerHTML = '';
  if (!info) {
    wrap.hidden = true;
    return;
  }
  if (state.analysis) {
    wrap.hidden = true;
    return;
  }
  const entries = [
    [t('background'), info.bg],
    [t('text'), info.fg],
  ]
    .map(([label, raw]) => [label, hexToRgb(raw)])
    .filter(([, rgb]) => rgb)
    .map(([label, rgb]) => [label, rgbToHex(rgb)]);
  if (!entries.length) {
    wrap.hidden = true;
    return;
  }
  wrap.hidden = false;
  for (const [label, hex] of entries) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'base-chip';
    btn.title = t('copyHex', cap(hex));
    btn.setAttribute('aria-label', t('copyLabelHex', [label, cap(hex)]));
    btn.innerHTML = `
      <span class="base-swatch" style="background:${hex}"></span>
      <span class="base-meta"><span class="label">${label}</span><span class="mono">${cap(hex)}</span></span>
      ${icon('i-copy', 'ico')}`;
    btn.addEventListener('click', async () => {
      setCurrent(hex);
      await copyValue(hex, { swatch: hex, label: t('labelCopied', label) });
    });
    wrap.append(btn);
  }
}

function applyPlatformHints() {
  const isMac = /mac/i.test(navigator.platform || navigator.userAgent);
  const hint = isMac ? '⌥⇧P' : 'Alt+Shift+P';
  const pick = $('#pick-shortcut');
  const footer = $('#footer-kbd-pick');
  if (pick) pick.textContent = isMac ? '⌥⇧P' : 'Alt ⇧ P';
  if (footer) footer.textContent = isMac ? '⌥⇧P' : 'Alt+Shift+P';
  $('#btn-pick').title = t('pickFromPageTitle', hint);
}

function renderAnalysis() {
  const loading = state.analysisLoading;
  const analysis = state.analysis;

  const baseColors = $('#page-base-colors');
  if (baseColors) baseColors.hidden = state.pageRestricted || Boolean(analysis) || !state.pageInfo;

  $('#analysis-loading').hidden = !loading;
  $('#analysis-empty').hidden = loading || Boolean(analysis);
  $('#analysis-body').hidden = loading || !analysis;
  $('#btn-analyze').disabled = loading;
  $('#btn-analyze').innerHTML = loading
    ? `<span class="spinner"></span><span>${t('reading')}</span>`
    : `${icon('i-scan')}<span>${t('analyze')}</span>`;

  if (!analysis) {
    $('#analysis-badge').hidden = true;
    return;
  }

  const colors = analysis.colors || [];
  const max = Math.max(0.0001, ...colors.map((c) => c.weight || c.count || 0));
  $('#analysis-badge').hidden = false;
  $('#analysis-badge').textContent = plural(colors.length, 'colorsOne', 'colorsMany');

  const summary = $('#analysis-summary');
  summary.innerHTML = '';
  const info = analysis.info || state.pageInfo || {};
  for (const [label, hex] of [
    [t('background'), info.bg],
    [t('text'), info.fg],
  ]) {
    const rgb = hexToRgb(hex);
    if (!rgb) continue;
    const clean = rgbToHex(rgb);
    const chip = document.createElement('div');
    chip.className = 'summary-chip';
    chip.innerHTML = `<span class="swatch-mini" style="background:${clean}"></span><span>${label}</span><strong>${cap(clean)}</strong>`;
    summary.append(chip);
  }

  const list = $('#analysis-results');
  list.innerHTML = '';
  for (const item of colors.slice(0, 12)) {
    const swatchRgb = hexToRgb(item.hex);
    if (!swatchRgb) continue;
    const hex = rgbToHex(swatchRgb);
    const ratio = Math.max(6, Math.round(((item.weight || item.count) / max) * 100));
    const row = document.createElement('div');
    row.className = 'color-row';
    row.tabIndex = 0;
    row.setAttribute('role', 'button');
    row.setAttribute('aria-label', t('copyHex', cap(hex)));
    row.innerHTML = `
      <span class="row-swatch" style="background:${hex}"></span>
      <span class="row-hex">${cap(hex)}</span>
      <span class="row-bar"><span style="width:${ratio}%;background:${hex}"></span></span>
      <span class="row-count">${item.count}×</span>
      <button type="button" class="row-add" title="${t('saveToPalette')}" aria-label="${t('saveHex', cap(hex))}">${icon('i-plus')}</button>`;
    row.addEventListener('click', (event) => {
      const add = event.target.closest('.row-add');
      if (add) {
        event.stopPropagation();
        addColor(hex);
        return;
      }
      copyHex(hex);
    });
    row.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        copyHex(hex);
      }
    });
    list.append(row);
  }
}

async function runAnalysis() {
  if (state.analysisLoading) return;
  if (PREVIEW) {
    state.analysisLoading = true;
    renderAnalysis();
    setTimeout(() => {
      state.analysisLoading = false;
      state.analysis = DEMO_ANALYSIS;
      renderAnalysis();
      toast(t('colorsFound', 6), 'success');
    }, 650);
    return;
  }
  if (!HAS_CHROME || !state.tabId) {
    toast(t('openRegularSite'), 'error');
    return;
  }
  state.analysisLoading = true;
  renderAnalysis();
  try {
    const res = await chrome.tabs.sendMessage(state.tabId, { type: 'CHROMA_ANALYZE' });
    if (!res || res.error) throw new Error(res?.error || 'analysis failed');
    state.analysis = res;
    if (res.info?.host) state.pageInfo = res.info;
    renderPageInfo();
    toast(t('colorsFound', res.colors?.length || 0), 'success', { duration: 1500 });
  } catch {
    toast(t('cantAnalyze'), 'error');
  } finally {
    state.analysisLoading = false;
    renderAnalysis();
  }
}

/* --------------------------------- gradient -------------------------------- */

function gradientCss() {
  const { start, end, angle, type } = state.gradient;
  if (type === 'radial') return `radial-gradient(circle at 50% 50%, ${cap(start)} 0%, ${cap(end)} 100%)`;
  return `linear-gradient(${angle}deg, ${cap(start)} 0%, ${cap(end)} 100%)`;
}

function renderGradient() {
  const { start, end, angle, type } = state.gradient;
  const css = gradientCss();
  const preview = $('#gradient-preview');
  preview.style.background = css;
  $('#gp-start-tag').textContent = cap(start);
  $('#gp-end-tag').textContent = cap(end);
  $('#gradient-css').textContent = css;

  $('#gp-start-swatch').style.background = start;
  $('#gp-end-swatch').style.background = end;
  $('#gp-start-color').value = start;
  $('#gp-end-color').value = end;
  if (document.activeElement !== $('#gp-start-text')) $('#gp-start-text').value = cap(start);
  if (document.activeElement !== $('#gp-end-text')) $('#gp-end-text').value = cap(end);

  $('#gradient-angle').value = String(angle);
  $('#gradient-angle-value').textContent = `${angle}°`;
  $('#gradient-angle').closest('.control-row').style.opacity = type === 'radial' ? '0.4' : '';
  $('#gradient-angle').closest('.control-row').style.pointerEvents = type === 'radial' ? 'none' : '';

  $$('#gradient-type button').forEach((btn) => {
    const active = btn.dataset.type === type;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function renderPresets() {
  const wrap = $('#gradient-presets');
  if (!wrap) return;
  wrap.innerHTML = '';
  for (const preset of GRADIENT_PRESETS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-swatch';
    btn.title = preset.name;
    btn.setAttribute('aria-label', t('gradientNamed', preset.name));
    btn.style.background = `linear-gradient(135deg, ${preset.start}, ${preset.end})`;
    btn.addEventListener('click', () => {
      state.gradient.start = preset.start;
      state.gradient.end = preset.end;
      saveGradient();
      renderGradient();
      toast(t('gradientNamed', preset.name), 'success', { swatch: preset.start, duration: 1400 });
    });
    wrap.append(btn);
  }
}

function randomPair() {
  const pool = [...new Set([...state.colors, ...state.recent])];
  if (pool.length >= 2) {
    const a = pool[Math.floor(Math.random() * pool.length)];
    const rest = pool.filter((c) => c !== a);
    const b = rest[Math.floor(Math.random() * rest.length)];
    return [a, b];
  }
  const h1 = Math.floor(Math.random() * 360);
  const h2 = (h1 + 70 + Math.floor(Math.random() * 140)) % 360;
  return [
    rgbToHex(hslToRgb({ h: h1, s: 82, l: 58 })),
    rgbToHex(hslToRgb({ h: h2, s: 74, l: 56 })),
  ];
}

/* -------------------------------- bindings -------------------------------- */

function bindEvents() {
  $$('.tab').forEach((btn) => {
    btn.addEventListener('click', () => activateTab(btn.dataset.tab));
  });

  $('#current-swatch').addEventListener('click', () => copyValue(currentValue(), { swatch: currentHex() }));
  $('#btn-copy-value').addEventListener('click', () => copyValue(currentValue(), { swatch: currentHex() }));
  $('#btn-copy-current').addEventListener('click', () => copyValue(currentValue(), { swatch: currentHex() }));
  $('#btn-save-current').addEventListener('click', () => addColor(currentHex()));

  $('#btn-pick').addEventListener('click', () => startCapture('picker'));
  $('#btn-inspect').addEventListener('click', () => startCapture('inspect'));
  $('#btn-analyze-shortcut').addEventListener('click', () => {
    activateTab('page');
    if (!state.analysis) runAnalysis();
  });
  $('#btn-open-palette').addEventListener('click', () => activateTab('palette'));
  $('#btn-options').addEventListener('click', () => {
    if (HAS_CHROME) chrome.runtime.openOptionsPage();
    else toast(t('settingsInExtension'), 'info');
  });
  $('#btn-shortcuts').addEventListener('click', () => {
    if (HAS_CHROME) chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }).catch(() => {});
    else toast(t('shortcutsHint'), 'info');
  });

  /* palette */
  $('#btn-add-swatch').addEventListener('click', () => $('#native-color-input').click());
  $('#native-color-input').addEventListener('change', (event) => addColor(event.target.value));
  $('#btn-palette-css').addEventListener('click', async () => {
    if (!state.colors.length) {
      toast(t('paletteEmpty'), 'info');
      return;
    }
    await copyValue(paletteCss(), { label: t('cssCopied') });
  });
  $('#btn-palette-export').addEventListener('click', () => {
    if (!state.colors.length) {
      toast(t('paletteEmpty'), 'info');
      return;
    }
    const blob = new Blob([paletteCss()], { type: 'text/css' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'chroma-palette.css';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(t('paletteExported'), 'success');
  });

  let clearTimer;
  $('#btn-palette-clear').addEventListener('click', () => {
    const btn = $('#btn-palette-clear');
    if (!state.colors.length) {
      toast(t('paletteAlreadyEmpty'), 'info');
      return;
    }
    if (!state.confirmClear) {
      state.confirmClear = true;
      btn.style.background = 'color-mix(in srgb, var(--danger) 16%, transparent)';
      btn.style.color = 'var(--danger)';
      toast(t('clickAgainToClear'), 'info', { duration: 2200 });
      clearTimer = setTimeout(() => {
        state.confirmClear = false;
        btn.style.background = '';
        btn.style.color = '';
      }, 2400);
      return;
    }
    clearTimeout(clearTimer);
    state.confirmClear = false;
    btn.style.background = '';
    btn.style.color = '';
    state.colors = [];
    saveColors();
    renderPalette();
    renderCurrent();
    toast(t('paletteCleared'), 'success');
  });

  /* gradient */
  $$('#gradient-type button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.gradient.type = btn.dataset.type;
      saveGradient();
      renderGradient();
    });
  });
  $('#gradient-angle').addEventListener('input', (event) => {
    state.gradient.angle = Number(event.target.value);
    saveGradient();
    renderGradient();
  });
  bindGradientStop('#gp-start-text', '#gp-start-color', 'start');
  bindGradientStop('#gp-end-text', '#gp-end-color', 'end');
  $('#btn-gradient-random').addEventListener('click', () => {
    const [start, end] = randomPair();
    state.gradient.start = start;
    state.gradient.end = end;
    saveGradient();
    renderGradient();
    toast(t('newColorPair'), 'success', { swatch: start });
  });
  $('#btn-gradient-copy').addEventListener('click', () => copyValue(gradientCss(), { label: t('gradientCopied') }));
  $('#btn-gradient-copy-code').addEventListener('click', () => copyValue(gradientCss(), { label: t('cssCopied') }));

  /* page */
  $('#btn-analyze').addEventListener('click', runAnalysis);
  $('#btn-page-refresh').addEventListener('click', async () => {
    state.analysis = null;
    state.pageInfo = null;
    state.pageRestricted = false;
    renderAnalysis();
    await requestPageInfo();
    toast(t('pageUpdated'), 'info', { duration: 1200 });
  });
  $('#btn-save-analysis').addEventListener('click', () => {
    const colors = state.analysis?.colors || [];
    if (!colors.length) return;
    let added = 0;
    for (const item of colors.slice(0, 10)) {
      if (addColor(item.hex, { silent: true })) added += 1;
    }
    renderPalette();
    renderCurrent();
    toast(added ? t('colorsSaved', added) : t('colorsAlreadySaved'), 'success');
  });

  document.addEventListener('keydown', (event) => {
    if (event.target.matches('input, textarea, select')) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (state.tab !== 'capture') return;
    const fmt = FORMATS.find((f) => f.key === event.key);
    if (fmt) {
      event.preventDefault();
      setFormat(fmt.id);
    }
  });
}

function bindGradientStop(textSelector, colorSelector, key) {
  const text = $(textSelector);
  const native = $(colorSelector);

  const commit = () => {
    const rgb = cssToRgb(text.value);
    if (!rgb) {
      text.classList.add('is-invalid');
      return;
    }
    text.classList.remove('is-invalid');
    state.gradient[key] = rgbToHex(rgb);
    saveGradient();
    renderGradient();
  };

  text.addEventListener('change', commit);
  text.addEventListener('blur', () => {
    if (text.classList.contains('is-invalid')) {
      text.value = cap(state.gradient[key]);
      text.classList.remove('is-invalid');
    }
  });
  text.addEventListener('input', () => {
    if (!text.value.trim()) return;
    text.classList.toggle('is-invalid', !cssToRgb(text.value));
  });
  text.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      text.blur();
    }
  });
  native.addEventListener('input', (event) => {
    state.gradient[key] = event.target.value;
    saveGradient();
    renderGradient();
  });
}

/* ---------------------------------- boot ---------------------------------- */

init().then(() => {
  const tab = params.get('tab');
  if (tab) activateTab(tab);
}).catch(() => {
  toast(t('cantLoad'), 'error');
});
