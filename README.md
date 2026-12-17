<div align="center">

<img src="icons/icon128.png" alt="Chroma logo" width="96" height="96" />

# Chroma — Color Picker & Eyedropper for Chrome

**Pick any color right from the page.** Eyedropper with a zoom magnifier, element color inspector, color palette, CSS gradient generator and website color analyzer — copy as HEX, RGB, HSL, OKLCH or CMYK.

[Website](https://st3rbenk.github.io/chroma/) · [Português](https://st3rbenk.github.io/chroma/pt-br/) · [Privacy policy](https://st3rbenk.github.io/chroma/store/privacy-policy.html) · [Install](#install)

![Manifest V3](https://img.shields.io/badge/Manifest-V3-8b5cf6?style=flat-square)
![Chrome 111+](https://img.shields.io/badge/Chrome-111%2B-22d3ee?style=flat-square)
![Languages](https://img.shields.io/badge/i18n-English%20%7C%20Portugu%C3%AAs-4ade80?style=flat-square)
![No tracking](https://img.shields.io/badge/data-100%25%20local-fbbf24?style=flat-square)

<img src="store/assets/screenshots/en/01-eyedropper-1280x800.png" alt="Chroma eyedropper with a zoomed magnifier picking a color on a web page" width="860" />

</div>

---

## Features

**Eyedropper with magnifier**
- Clicking the toolbar icon starts the eyedropper and opens the Chroma side panel beside the page (or you can set the icon to open the panel only)
- Zoom magnifier adjustable with the scroll wheel (12× by default, 4×–24×)
- Live preview of HEX, RGB, HSL, OKLCH and CMYK
- Keys `1`–`5` copy the matching format; a click copies your default format
- `Esc` cancels at any time

**Element inspector**
- Highlights the element under the cursor with its tag name and size
- Lists background, text, border and gradient colors with swatches
- Click a row to copy its value; click the element to copy its background color

**Palette and recent colors**
- Persistent palette with up to 64 colors and the last 12 picks
- One-click copy, per-color removal and CSS export (`chroma-palette.css` with `--chroma-*` variables)

**CSS gradient generator**
- Live preview, linear/radial type, angle and two editable stops
- Presets, random pairs and one-click CSS copy

**Website color analyzer**
- Extracts the most-used colors on the page with counts and share
- Detects the site's base background and text colors and saves the top colors to your palette

**Extras**
- WCAG contrast ratio against black and white
- Dark, light or system theme
- Context menu items and keyboard shortcuts
- Interface in **English** and **Portuguese (Brazil)**, following your Chrome language

---

## Install

**Chrome Web Store:** coming soon (under review).

**From source** (no build step, no dependencies):

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode** (top-right corner).
4. Click **Load unpacked** and select the `chroma` folder.
5. Pin the icon to the toolbar for quick access.

---

## Usage

### Toolbar icon

By default, **clicking the Chroma icon** starts the eyedropper on the active page. Change it in **Settings → Icon click action** to open the full panel in its own window instead.

The panel can also be opened with `Alt+Shift+C` or from the page's context menu.

### Panel tabs

| Tab | What it does |
| --- | --- |
| **Pick** | Current color, formats, contrast, eyedropper, inspector and analysis |
| **Palette** | Saved colors, add a color manually, export and clear |
| **Gradient** | Build, preview and copy gradients |
| **Page** | Analyze the site's colors and save the top ones |

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Click the icon | Starts the eyedropper and opens the side panel (default), or opens the panel only |
| `Alt+Shift+C` | Open the Chroma panel |
| `Alt+Shift+P` | Start the eyedropper |
| `Alt+Shift+I` | Start the element inspector |
| `1`–`5` | Copy a format in the magnifier (HEX, RGB, HSL, OKLCH, CMYK) |
| Scroll | Adjust magnifier zoom |
| `Esc` | Cancel picking/inspecting |

Shortcuts can be customized at `chrome://extensions/shortcuts`.

### Context menu

Right-click any page for **Pick color with Chroma**, **Inspect element colors** and **Open Chroma panel**.

---

## Settings

Open them from the gear icon in the panel or via `chrome://extensions` → **Details** → **Extension options**.

- **Icon click action:** eyedropper + side panel (default) or panel only
- **Theme:** dark, light or system
- **Default format:** HEX, RGB, HSL, OKLCH or CMYK
- **Initial zoom:** 4× to 24×
- **Copy automatically:** copies the value when you pick a color
- **Save automatically:** adds picks to the palette (inspector copies excluded)
- **Data:** export the palette as CSS, clear the palette or recents with confirmation
- **Shortcuts:** direct link to Chrome's shortcuts page

---

## Privacy and permissions

Chroma runs entirely in your browser. **No data is sent to any server** — no analytics, no telemetry, no network requests. Read the full [privacy policy](https://st3rbenk.github.io/chroma/store/privacy-policy.html).

| Permission | Why |
| --- | --- |
| `activeTab` | Access the current page only when you trigger the extension |
| `sidePanel` | Show the Chroma panel docked beside the page when the icon is clicked |
| `scripting` | Inject the eyedropper/inspector overlay on demand |
| `storage` | Keep settings, palette and recents locally |
| `contextMenus` | Add the Chroma items to the context menu |
| `clipboardWrite` | Copy color values to the clipboard |

The eyedropper uses `chrome.tabs.captureVisibleTab` only while it is open. Pixels are processed in memory; only the chosen color value is saved.

---

## Project structure

```
chroma/
├── manifest.json              # Manifest V3 (default_locale: en)
├── _locales/                  # en + pt_BR messages (generated)
├── icons/                     # 16/32/48/128 icons and SVG logo
├── src/
│   ├── background.js          # Service worker: capture, storage, menus, commands
│   ├── content/content.js     # Overlay: eyedropper, inspector, page analysis
│   ├── popup/                 # Panel UI (popup.html/.css/.js)
│   ├── sidepanel/             # Side panel wrapper (loads the panel in the side panel)
│   ├── options/               # Settings page
│   └── shared/
│       ├── color.js           # Conversions, parsing, contrast and formats
│       ├── i18n.js            # chrome.i18n helpers + preview fallback
│       ├── icons.js           # SVG icon sprite
│       └── theme.css          # Shared tokens and components
├── index.html, pt-br/         # Website (GitHub Pages), EN + PT
├── store/                     # Chrome Web Store listing, assets, privacy policy
└── tools/
    ├── build-locales.py       # Generates _locales from a single source
    ├── make-icons.py          # Generates PNG icons and the SVG logo
    ├── package.sh             # Builds dist/chroma-<version>.zip
    └── overlay-harness.html   # Overlay test page without the extension
```

---

## Development

### Translations

All user-facing strings live in `tools/build-locales.py` (English + Portuguese side by side). After editing, regenerate:

```bash
python3 tools/build-locales.py
```

HTML uses `data-i18n`, `data-i18n-html`, `data-i18n-title` and `data-i18n-aria` attributes; JavaScript uses `t('key')` from `src/shared/i18n.js`.

### Preview without installing

The panel and settings detect missing Chrome APIs and show demo data:

```bash
python3 -m http.server 4173
```

- Panel: `http://127.0.0.1:4173/src/popup/popup.html?preview=1`
- Panel window mode: `?preview=1&panel=1`
- Tabs: `?preview=1&tab=capture|palette|gradient|page`
- Language: add `&lang=en` or `&lang=pt`
- Settings: `http://127.0.0.1:4173/src/options/options.html?lang=en`

### Overlay test page

`tools/overlay-harness.html` mocks the Chrome APIs and loads `src/content/content.js`: `?mode=pick` opens the eyedropper, `?mode=inspect` opens the inspector.

### Icons and package

```bash
python3 tools/make-icons.py   # icons/*.png + logo.svg
./tools/package.sh            # dist/chroma-<version>.zip (manifest.json at the root)
```

### Quick checks

```bash
for f in src/background.js src/content/content.js src/popup/popup.js src/options/options.js src/shared/*.js; do node --check "$f"; done
python3 -c "import json; json.load(open('manifest.json'))"
```

---

## Limitations

- Chrome internal pages (`chrome://`, the Web Store, the PDF viewer) don't allow script injection; the panel warns you and disables actions.
- The extension works on the page's main frame; cross-origin iframes are not inspected.
- Picking uses the visible area of the tab — scroll to the region you want before picking.

---

Made by [Thiago Xavier](https://github.com/St3rbenK) · [thiago@thothfy.com.br](mailto:thiago@thothfy.com.br)
