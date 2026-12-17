// Chroma — i18n helpers (ES module, used by popup & options).
// Inside the extension it uses chrome.i18n (_locales/<lang>/messages.json).
// In preview mode (plain http, no chrome.i18n) it loads the same JSON files,
// choosing the language from ?lang=en|pt or the browser language.

const HAS_I18N = typeof chrome !== 'undefined' && typeof chrome?.i18n?.getMessage === 'function' && Boolean(chrome?.runtime?.id);

let previewMessages = null;
let previewLocale = 'en';

function loadPreviewMessages() {
  if (previewMessages) return previewMessages;
  const param = new URLSearchParams(location.search).get('lang');
  const wanted = (param || navigator.language || 'en').toLowerCase();
  previewLocale = wanted.startsWith('pt') ? 'pt_BR' : 'en';
  try {
    const xhr = new XMLHttpRequest();
    xhr.open('GET', new URL(`../../_locales/${previewLocale}/messages.json`, import.meta.url).href, false);
    xhr.send();
    previewMessages = JSON.parse(xhr.responseText);
  } catch {
    previewMessages = {};
  }
  return previewMessages;
}

function resolvePreview(key, subs) {
  const entry = loadPreviewMessages()[key];
  if (!entry) return '';
  const values = subs === undefined ? [] : Array.isArray(subs) ? subs : [subs];
  let message = entry.message;
  for (const [name, def] of Object.entries(entry.placeholders || {})) {
    const content = def.content.replace(/\$(\d)/g, (_, n) => String(values[Number(n) - 1] ?? ''));
    message = message.replace(new RegExp(`\\$${name}\\$`, 'gi'), content);
  }
  return message.replace(/\$\$/g, '$');
}

/** Translate a message key. `subs` may be a value or an array of values for $1, $2… */
export function t(key, subs) {
  if (HAS_I18N) {
    const values = subs === undefined ? undefined : (Array.isArray(subs) ? subs : [subs]).map(String);
    return chrome.i18n.getMessage(key, values) || key;
  }
  return resolvePreview(key, subs) || key;
}

/** UI language as a BCP-47 tag (e.g. "en", "pt-BR"). */
export function uiLang() {
  if (HAS_I18N) {
    const ui = chrome.i18n.getUILanguage?.() || 'en';
    return ui.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
  }
  loadPreviewMessages();
  return previewLocale === 'pt_BR' ? 'pt-BR' : 'en';
}

/** "1 color" / "3 colors". */
export function plural(count, oneKey, manyKey) {
  return t(count === 1 ? oneKey : manyKey, count);
}

/**
 * Applies translations to elements marked with:
 *   data-i18n="key"          → textContent
 *   data-i18n-html="key"     → innerHTML (trusted, from our own catalog)
 *   data-i18n-title="key"    → title
 *   data-i18n-aria="key"     → aria-label
 *   data-i18n-placeholder="key"
 */
export function applyI18n(root = document) {
  if (root === document) {
    document.documentElement.lang = uiLang();
    const titleKey = document.documentElement.dataset.i18nDoctitle;
    if (titleKey) document.title = t(titleKey);
  }
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-title]')) el.title = t(el.dataset.i18nTitle);
  for (const el of root.querySelectorAll('[data-i18n-aria]')) el.setAttribute('aria-label', t(el.dataset.i18nAria));
  for (const el of root.querySelectorAll('[data-i18n-placeholder]')) el.placeholder = t(el.dataset.i18nPlaceholder);
}
