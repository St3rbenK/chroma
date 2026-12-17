# Chrome Web Store listing — Chroma

Copy these texts into the **Chrome Web Store Developer Dashboard**. Fields follow the order of the form.
The default listing is **English**; a **Portuguese (Brazil)** translation is provided at the end.

The extension name and short description come from `_locales/*/messages.json` (`extName`, `extDescription`).

---

## Store listing — English (default)

| Field | Value |
| --- | --- |
| **Name** (from manifest) | `Chroma — Color Picker & Eyedropper` |
| **Summary** (from manifest, max 132) | `Eyedropper, color inspector, palette and gradients for any page. Fast, precise and beautiful.` |
| **Category** | `Developer Tools` (alternative: `Art & Design`) |
| **Language** | `English` |
| **Homepage URL** | `https://st3rbenk.github.io/chroma/` |
| **Support URL** | `https://github.com/St3rbenK/chroma/issues` |
| **Support email** | `thiago@thothfy.com.br` |

### Detailed description

```text
Chroma turns Chrome into a complete color picker: pick, inspect, organize and generate colors without leaving the page — with a clean, dark interface in English and Portuguese.

ONE CLICK TO PICK
• Click the toolbar icon to start the eyedropper and open the Chroma side panel beside the page
• Zoom magnifier that follows the cursor, adjustable with the scroll wheel
• Keys 1–5 instantly copy HEX, RGB, HSL, OKLCH or CMYK
• Esc cancels at any time

ELEMENT INSPECTOR
• Highlights the element under the cursor with its tag and size
• Lists background, text, border and gradient colors with swatches
• Click any value to copy it

PALETTE & RECENT COLORS
• Persistent palette with up to 64 colors and your last 12 picks
• One-click copy, per-color removal and CSS export with --chroma-* variables
• Add colors manually in HEX

CSS GRADIENT GENERATOR
• Live preview with linear or radial type, angle and two editable stops
• Presets, random pairs and one-click CSS copy

WEBSITE COLOR ANALYZER
• Find the most-used colors on any site, with counts and share
• Detects the site's base background and text and saves the top colors to your palette

EXTRAS
• WCAG contrast ratio against black and white
• Dark, light or system theme
• Settings for default format, magnifier zoom, auto copy/save and icon action
• Customizable keyboard shortcuts and context menu items

PRIVACY
• 100% local: no data ever leaves your browser
• No servers, no analytics, no telemetry, no ads
• Only the permissions it needs (activeTab, sidePanel, scripting, storage, contextMenus, clipboardWrite)
• Open source: https://github.com/St3rbenK/chroma

DEFAULT SHORTCUTS
• Alt+Shift+C opens the full Chroma panel
• Alt+Shift+P starts the eyedropper
• Alt+Shift+I starts the element inspector
• 1–5 pick a format while using the eyedropper

Built for front-end developers, UI designers and anyone who needs a website's color without opening DevTools.
```

### Screenshots (1280×800, upload in this order)

| # | File | Caption |
| --- | --- | --- |
| 1 | `assets/screenshots/en/01-eyedropper-1280x800.png` | Pick any color right from the page, with a zoom magnifier and five formats. |
| 2 | `assets/screenshots/en/02-panel-1280x800.png` | Full panel: current color, formats, WCAG contrast, eyedropper, inspector and analysis. |
| 3 | `assets/screenshots/en/03-palette-gradients-1280x800.png` | Save colors, export CSS and build gradients ready to copy. |
| 4 | `assets/screenshots/en/04-page-analysis-1280x800.png` | Discover the most-used colors on any website. |
| 5 | `assets/screenshots/en/05-settings-1280x800.png` | Theme, default format, zoom and what the icon does. |

### Other graphics

| Asset | File | Size |
| --- | --- | --- |
| Store icon | `assets/icon128.png` | 128×128 |
| Small promo tile | `assets/promo-tile-440x280.png` | 440×280 |
| Marquee promo tile (optional) | `assets/promo-marquee-1400x560.png` | 1400×560 |

---

## Privacy practices tab

### Single purpose

> Capture, inspect, and organize colors from web pages, including palette and gradient tools built from captured colors.

### Permission justifications

| Permission | Justification |
| --- | --- |
| `activeTab` | Grants temporary access to the active tab only when the user clicks the extension icon, presses a shortcut, picks a context menu item, or clicks a panel button, in order to capture or analyze colors. |
| `scripting` | Injects the eyedropper/inspector overlay and style reader into the active tab when the user starts a capture or page analysis. Runs locally only. |
| `storage` | Uses `chrome.storage.local` to keep settings, color palette, recent colors, last color, and gradient on the user's device. Nothing is synced or transmitted. |
| `contextMenus` | Adds "Pick color with Chroma", "Inspect element colors", and "Open Chroma panel" to the page context menu. |
| `clipboardWrite` | Copies only the color value, CSS palette, or gradient the user explicitly asked to copy to the clipboard. |
| `sidePanel` | Opens the Chroma side panel beside the page when the user clicks the extension icon, so the color tools stay available while picking colors. |

### Remote code

- "Are you using remote code?" → **No, I am not using remote code.**
- The extension loads only packaged files (local JS, CSS, HTML, JSON, SVG and PNG).

### Data usage

- **Does not collect user data.** Leave every data category unchecked (personally identifiable information, health, financial, authentication, personal communications, location, web history, user activity, website content).
- Check the three required certifications:
  - I do not sell or transfer user data to third parties, outside of the approved use cases.
  - I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
  - I do not use or transfer user data to determine creditworthiness or for lending purposes.

### Privacy policy URL

```
https://st3rbenk.github.io/chroma/store/privacy-policy.html
```

---

## Test instructions (for reviewers)

```text
1. Install the extension and open any regular website (e.g. https://example.com).
2. Click the Chroma toolbar icon: the eyedropper opens on the page and the Chroma side panel opens beside it. Click to copy a color; press Esc to cancel.
3. Press Alt+Shift+C (or set "Icon click action" to "Panel" in the options) to open the full panel.
4. In the panel, explore the Pick, Palette, Gradient and Page tabs. On "Page", click "Analyze" to see the site's most-used colors.
5. Right-click any page to see "Pick color with Chroma", "Inspect element colors" and "Open Chroma panel".
6. No login or external data is required; the extension makes no network requests.
```

---

## Store listing — Português (Brasil)

Add **Portuguese (Brazil)** as an extra language in the listing and paste the text below. Name and summary come from `_locales/pt_BR/messages.json`.

| Field | Value |
| --- | --- |
| **Nome** (from manifest) | `Chroma — Conta-gotas e Color Picker` |
| **Resumo** (from manifest) | `Conta-gotas, inspetor de cores, paleta e gradientes para qualquer página. Rápido, preciso e bonito.` |

### Descrição detalhada

```text
Chroma transforma o seu Chrome em um conta-gotas completo: capture, inspecione, organize e gere cores sem sair da página — com uma interface escura e limpa, em português e inglês.

UM CLIQUE PARA CAPTURAR
• Clique no ícone na barra para iniciar o conta-gotas e abrir o painel lateral do Chroma ao lado da página
• Lupa ampliada que segue o cursor, com zoom ajustável pelo scroll
• Teclas 1–5 copiam na hora: HEX, RGB, HSL, OKLCH ou CMYK
• Esc cancela a qualquer momento

INSPETOR DE ELEMENTO
• Destaque do elemento sob o cursor com tag e dimensões
• Fundo, texto, borda e gradiente listados com amostra visual
• Clique em qualquer valor para copiar

PALETA E RECENTES
• Paleta persistente com até 64 cores e histórico das 12 últimas capturas
• Cópia com um clique, remoção individual e exportação em CSS com variáveis --chroma-*
• Adição manual de cores em HEX

GERADOR DE GRADIENTES CSS
• Prévia ao vivo com tipo linear ou radial, ângulo e dois stops editáveis
• Presets prontos, geração aleatória e cópia do CSS em um clique

ANÁLISE DE CORES DO SITE
• Descubra as cores mais usadas do site, com contagem e proporção
• Identifica a base do site (fundo e texto) e salva as principais na paleta

EXTRAS
• Contraste WCAG calculado para preto e branco
• Temas escuro, claro ou sistema
• Configurações de formato padrão, zoom, cópia/salvamento automáticos e ação do ícone
• Atalhos de teclado e menu de contexto personalizáveis

PRIVACIDADE
• 100% local: nenhum dado sai do seu navegador
• Sem servidores, sem analytics, sem telemetria, sem anúncios
• Só usa as permissões necessárias (activeTab, sidePanel, scripting, storage, contextMenus, clipboardWrite)
• Código aberto: https://github.com/St3rbenK/chroma

ATALHOS PADRÃO
• Alt+Shift+C abre o painel completo do Chroma
• Alt+Shift+P inicia o conta-gotas
• Alt+Shift+I inicia o inspetor de elemento
• 1–5 escolhem o formato durante a captura

Feito para desenvolvedores front-end, designers de UI e qualquer pessoa que precise pegar a cor de um site sem abrir o DevTools.
```

### Screenshots (pt-BR)

| # | File | Legenda |
| --- | --- | --- |
| 1 | `assets/screenshots/pt-BR/01-conta-gotas-1280x800.png` | Capture qualquer cor da página, com lupa ampliada e cinco formatos. |
| 2 | `assets/screenshots/pt-BR/02-painel-1280x800.png` | Painel completo: cor atual, formatos, contraste WCAG, conta-gotas, inspetor e análise. |
| 3 | `assets/screenshots/pt-BR/03-paleta-gradientes-1280x800.png` | Salve cores, exporte CSS e monte gradientes prontos para copiar. |
| 4 | `assets/screenshots/pt-BR/04-analise-pagina-1280x800.png` | Descubra as cores mais usadas de qualquer site. |
| 5 | `assets/screenshots/pt-BR/05-configuracoes-1280x800.png` | Tema, formato padrão, zoom e ação do ícone. |

Promo tiles (pt-BR): `assets/promo-tile-440x280.pt-BR.png`, `assets/promo-marquee-1400x560.pt-BR.png`.
