import { FORMATS } from '../shared/color.js';
import { mountIcons } from '../shared/icons.js';
import { t, applyI18n } from '../shared/i18n.js';

mountIcons();

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const PREVIEW = new URLSearchParams(location.search).has('preview');
const HAS_CHROME = typeof chrome !== 'undefined' && Boolean(chrome?.runtime?.id);

const DEFAULTS = {
  format: 'hex',
  theme: 'dark',
  autoCopy: true,
  autoSave: true,
  initialZoom: 12,
  iconAction: 'picker',
};

const state = {
  settings: { ...DEFAULTS },
  colors: [],
  recent: [],
  confirm: { palette: false, recent: false },
};

const DEMO = {
  colors: ['#f97316', '#8b5cf6', '#22d3ee', '#f43f5e', '#4ade80', '#facc15', '#0ea5e9', '#e11d48', '#a3e635'],
  recent: ['#8b5cf6', '#f97316', '#22d3ee', '#f43f5e', '#4ade80', '#facc15'],
};

/* --------------------------------- helpers --------------------------------- */

function toast(message, tone = 'success') {
  const stack = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  const iconId = tone === 'error' ? 'i-alert' : tone === 'info' ? 'i-info' : 'i-check';
  const iconColor = tone === 'error' ? 'var(--danger)' : tone === 'info' ? 'var(--muted)' : '';
  el.innerHTML = `<svg class="ico ico-sm toast-icon" style="${iconColor ? `color:${iconColor}` : ''}"><use href="#${iconId}"></use></svg><span>${message}</span>`;
  stack.append(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 180);
  }, 2000);
}

async function readStore() {
  if (!HAS_CHROME) {
    return { settings: { ...DEFAULTS }, colors: DEMO.colors, recent: DEMO.recent };
  }
  const data = await chrome.storage.local.get(['chroma:settings', 'chroma:colors', 'chroma:recent']);
  return {
    settings: { ...DEFAULTS, ...(data['chroma:settings'] || {}) },
    colors: Array.isArray(data['chroma:colors']) ? data['chroma:colors'] : [],
    recent: Array.isArray(data['chroma:recent']) ? data['chroma:recent'] : [],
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

function resolveTheme(mode) {
  if (mode === 'system') return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  return mode === 'light' ? 'light' : 'dark';
}

function applyTheme() {
  document.documentElement.dataset.theme = resolveTheme(state.settings.theme);
}

/* ---------------------------------- render --------------------------------- */

function renderTheme() {
  $$('[data-theme-option]').forEach((btn) => {
    const active = btn.dataset.themeOption === state.settings.theme;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function renderFormats() {
  const wrap = $('#format-options');
  wrap.innerHTML = '';
  for (const fmt of FORMATS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.format = fmt.id;
    btn.textContent = fmt.label;
    btn.setAttribute('aria-pressed', String(state.settings.format === fmt.id));
    if (state.settings.format === fmt.id) btn.classList.add('is-active');
    btn.addEventListener('click', () => {
      saveSettings({ format: fmt.id });
      renderFormats();
      toast(t('defaultFormatToast', fmt.label), 'info');
    });
    wrap.append(btn);
  }
}

function renderIconAction() {
  const action = state.settings.iconAction === 'panel' ? 'panel' : 'picker';
  $$('[data-icon-action]').forEach((btn) => {
    const active = btn.dataset.iconAction === action;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function renderControls() {
  $$('[data-setting]').forEach((btn) => {
    const key = btn.dataset.setting;
    btn.setAttribute('aria-checked', String(Boolean(state.settings[key])));
  });
  $('#zoom-input').value = String(state.settings.initialZoom);
  $('#zoom-value').textContent = `${state.settings.initialZoom}×`;
}

function renderCounts() {
  $('#palette-count').textContent = String(state.colors.length);
  $('#recent-count').textContent = String(state.recent.length);
}

function renderAll() {
  applyTheme();
  renderTheme();
  renderFormats();
  renderIconAction();
  renderControls();
  renderCounts();
}

/* --------------------------------- actions --------------------------------- */

function exportPalette() {
  if (!state.colors.length) {
    toast(t('paletteEmpty'), 'info');
    return;
  }
  const lines = state.colors.map((hex, i) => `  --chroma-${i + 1}: ${hex.toUpperCase()};`);
  const css = `/* Chroma palette */\n:root {\n${lines.join('\n')}\n}\n`;
  const blob = new Blob([css], { type: 'text/css' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'chroma-palette.css';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t('paletteExportedFile'));
}

function clearPalette() {
  const btn = $('#btn-clear-palette');
  if (!state.colors.length) {
    toast(t('paletteAlreadyEmpty'), 'info');
    return;
  }
  if (!state.confirm.palette) {
    state.confirm.palette = true;
    btn.textContent = t('confirmQ');
    setTimeout(() => {
      state.confirm.palette = false;
      btn.textContent = t('clear');
    }, 2600);
    return;
  }
  state.confirm.palette = false;
  btn.textContent = t('clear');
  state.colors = [];
  persist('chroma:colors', []);
  renderCounts();
  toast(t('paletteCleared'));
}

function clearRecent() {
  const btn = $('#btn-clear-recent');
  if (!state.recent.length) {
    toast(t('noRecent'), 'info');
    return;
  }
  if (!state.confirm.recent) {
    state.confirm.recent = true;
    btn.textContent = t('confirmQ');
    setTimeout(() => {
      state.confirm.recent = false;
      btn.textContent = t('clear');
    }, 2600);
    return;
  }
  state.confirm.recent = false;
  btn.textContent = t('clear');
  state.recent = [];
  persist('chroma:recent', []);
  renderCounts();
  toast(t('recentCleared'));
}

/* --------------------------------- bindings -------------------------------- */

function bindEvents() {
  $$('[data-theme-option]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettings({ theme: btn.dataset.themeOption });
      applyTheme();
      renderTheme();
    });
  });

  $$('[data-icon-action]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const action = btn.dataset.iconAction === 'panel' ? 'panel' : 'picker';
      saveSettings({ iconAction: action });
      renderIconAction();
      toast(action === 'panel' ? t('iconActionPanelToast') : t('iconActionPickerToast'), 'info');
    });
  });

  $$('[data-setting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.setting;
      saveSettings({ [key]: !state.settings[key] });
      renderControls();
    });
  });

  $('#zoom-input').addEventListener('input', (event) => {
    $('#zoom-value').textContent = `${event.target.value}×`;
  });
  $('#zoom-input').addEventListener('change', (event) => {
    saveSettings({ initialZoom: Number(event.target.value) });
  });

  $('#btn-export').addEventListener('click', exportPalette);
  $('#btn-clear-palette').addEventListener('click', clearPalette);
  $('#btn-clear-recent').addEventListener('click', clearRecent);

  const openShortcuts = () => {
    if (HAS_CHROME) chrome.tabs.create({ url: 'chrome://extensions/shortcuts' }).catch(() => {});
    else toast(t('shortcutsByChrome'), 'info');
  };
  $('#btn-shortcuts-page').addEventListener('click', openShortcuts);

  $$('.side-link').forEach((link) => {
    link.addEventListener('click', () => {
      $$('.side-link').forEach((item) => item.classList.toggle('is-active', item === link));
      document.getElementById(link.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const sections = $$('.section');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const id = visible.target.id;
        $$('.side-link').forEach((link) => link.classList.toggle('is-active', link.dataset.target === id));
      },
      { rootMargin: '-15% 0px -60% 0px', threshold: [0.1, 0.5] },
    );
    sections.forEach((section) => observer.observe(section));
  }

  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => {
    if (state.settings.theme === 'system') applyTheme();
  });

  if (HAS_CHROME) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes['chroma:settings']) {
        state.settings = { ...DEFAULTS, ...(changes['chroma:settings'].newValue || {}) };
        renderAll();
      }
      if (changes['chroma:colors']) {
        state.colors = changes['chroma:colors'].newValue || [];
        renderCounts();
      }
      if (changes['chroma:recent']) {
        state.recent = changes['chroma:recent'].newValue || [];
        renderCounts();
      }
    });
  }
}

/* ---------------------------------- boot ----------------------------------- */

async function init() {
  applyI18n();
  const stored = await readStore();
  state.settings = stored.settings;
  state.colors = stored.colors;
  state.recent = stored.recent;

  if (HAS_CHROME) {
    try {
      const version = chrome.runtime.getManifest().version;
      $('#about-version').textContent = version;
      $$('.side-brand-text .mono').forEach((el) => {
        el.textContent = `v${version}`;
      });
    } catch {
      /* noop */
    }
  }

  renderAll();
  bindEvents();
}

init().catch(() => toast(t('cantLoadSettings'), 'error'));
