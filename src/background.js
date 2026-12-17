// Chroma — service worker: screenshot capture, history, context menus, commands.

const DEFAULTS = {
  format: 'hex',
  theme: 'dark',
  autoCopy: true,
  autoSave: true,
  initialZoom: 12,
  iconAction: 'picker',
};

const MENU_PICK = 'chroma-pick';
const MENU_INSPECT = 'chroma-inspect';
const MENU_PANEL = 'chroma-panel';

async function getSettings() {
  try {
    const data = await chrome.storage.local.get('chroma:settings');
    return { ...DEFAULTS, ...(data['chroma:settings'] || {}) };
  } catch {
    return { ...DEFAULTS };
  }
}

async function ensureDefaults() {
  try {
    const data = await chrome.storage.local.get('chroma:settings');
    if (!data['chroma:settings']) {
      await chrome.storage.local.set({ 'chroma:settings': { ...DEFAULTS } });
    }
  } catch {
    /* noop */
  }
}

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: MENU_PICK,
      title: chrome.i18n.getMessage('menuPick'),
      contexts: ['page', 'frame', 'selection', 'link', 'image', 'video', 'audio'],
    });
    chrome.contextMenus.create({
      id: MENU_INSPECT,
      title: chrome.i18n.getMessage('menuInspect'),
      contexts: ['page', 'frame', 'selection', 'link', 'image'],
    });
    chrome.contextMenus.create({
      id: MENU_PANEL,
      title: chrome.i18n.getMessage('menuPanel'),
      contexts: ['page', 'frame', 'selection', 'link', 'image'],
    });
  });
}

async function applyAction() {
  const settings = await getSettings();
  try {
    await chrome.action.setPopup({ popup: '' });
    await chrome.action.setTitle({
      title: chrome.i18n.getMessage(settings.iconAction === 'panel' ? 'actionTitlePanel' : 'actionTitlePick'),
    });
  } catch {
    /* noop */
  }
}

function openSidePanel(tabId) {
  try {
    const result = chrome.sidePanel.open({ tabId });
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    /* side panel unavailable */
  }
}

async function openPanel(tabId) {
  const base = chrome.runtime.getURL('src/popup/popup.html?panel=1');
  const url = tabId ? `${base}&tabId=${tabId}` : base;
  try {
    await chrome.windows.create({ url, type: 'popup', width: 440, height: 680 });
  } catch {
    chrome.tabs.create({ url }).catch(() => {});
  }
}

async function activeNormalTab() {
  const [focused] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (focused && !String(focused.url || '').startsWith(chrome.runtime.getURL(''))) return focused;
  const [tab] = await chrome.tabs.query({ active: true, windowType: 'normal' });
  return tab || null;
}

async function ensureContent(tabId) {
  try {
    const res = await chrome.tabs.sendMessage(tabId, { type: 'CHROMA_PING' });
    if (res?.ok) return true;
  } catch {
    /* not injected */
  }
  await chrome.scripting.executeScript({ target: { tabId }, files: ['src/content/content.js'] });
  await new Promise((resolve) => setTimeout(resolve, 60));
  return true;
}

async function launch(tabId, type) {
  const settings = await getSettings();
  try {
    await ensureContent(tabId);
    await chrome.tabs.sendMessage(tabId, {
      type,
      options: {
        format: settings.format,
        zoom: settings.initialZoom,
        autoCopy: settings.autoCopy,
      },
    });
  } catch {
    /* restricted page (chrome://, web store, PDF viewer, file URLs without access) */
  }
}

async function recordColor(color) {
  if (!color || !color.hex) return;
  const hex = String(color.hex).toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(hex)) return;

  const data = await chrome.storage.local.get(['chroma:settings', 'chroma:colors', 'chroma:recent']);
  const settings = { ...DEFAULTS, ...(data['chroma:settings'] || {}) };

  const recent = [hex, ...(data['chroma:recent'] || []).filter((item) => item !== hex)].slice(0, 12);
  const updates = {
    'chroma:last': hex,
    'chroma:recent': recent,
  };

  if (settings.autoSave && color.source !== 'inspector') {
    updates['chroma:colors'] = [hex, ...(data['chroma:colors'] || []).filter((item) => item !== hex)].slice(0, 64);
  }

  await chrome.storage.local.set(updates);
}

/* ---------------------------------- setup --------------------------------- */

chrome.runtime.onInstalled.addListener(() => {
  ensureDefaults().then(applyAction);
  createMenus();
});

chrome.runtime.onStartup.addListener(() => {
  ensureDefaults().then(applyAction);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes['chroma:settings']) applyAction();
});

/* ---------------------------------- action -------------------------------- */

chrome.action.onClicked.addListener((tab) => {
  if (!tab?.id) return;
  // Open the side panel synchronously while the click gesture is still active.
  openSidePanel(tab.id);
  getSettings().then((settings) => {
    if (settings.iconAction !== 'panel') launch(tab.id, 'CHROMA_PICK');
  });
});

/* -------------------------------- messaging -------------------------------- */

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return undefined;

  if (message.type === 'CHROMA_CAPTURE') {
    const windowId = sender.tab?.windowId;
    chrome.tabs
      .captureVisibleTab(windowId, { format: 'png' })
      .then((dataUrl) => sendResponse({ ok: true, dataUrl }))
      .catch((error) => sendResponse({ ok: false, error: String(error?.message || error) }));
    return true;
  }

  if (message.type === 'CHROMA_RESULT') {
    recordColor(message.color)
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  return undefined;
});

/* ------------------------------- context menus ------------------------------ */

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_PANEL) {
    openPanel(tab?.id);
    return;
  }
  if (!tab?.id) return;
  if (info.menuItemId === MENU_PICK) launch(tab.id, 'CHROMA_PICK');
  else if (info.menuItemId === MENU_INSPECT) launch(tab.id, 'CHROMA_INSPECT');
});

/* --------------------------------- commands -------------------------------- */

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'open-panel') {
    const tab = await activeNormalTab();
    openPanel(tab?.id);
    return;
  }
  if (command !== 'start-picker' && command !== 'start-inspector') return;
  const tab = await activeNormalTab();
  if (!tab?.id) return;
  launch(tab.id, command === 'start-picker' ? 'CHROMA_PICK' : 'CHROMA_INSPECT');
});
