#!/usr/bin/env python3
"""Generates _locales/en/messages.json and _locales/pt_BR/messages.json.

Single source of truth for every user-facing string in Chroma.
Use $1, $2… for substitutions; they are turned into Chrome i18n placeholders.

    python3 tools/build-locales.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent

# key: (English, Português)
M = {
    # ------------------------------------------------------------------ manifest
    "extName": ("Chroma — Color Picker & Eyedropper", "Chroma — Conta-gotas e Color Picker"),
    "extShortName": ("Chroma", "Chroma"),
    "extDescription": (
        "Eyedropper, color inspector, palette and gradients for any page. Fast, precise and beautiful.",
        "Conta-gotas, inspetor de cores, paleta e gradientes para qualquer página. Rápido, preciso e bonito.",
    ),
    "actionTitlePick": ("Chroma — pick color", "Chroma — capturar cor"),
    "actionTitlePanel": ("Chroma — open panel", "Chroma — abrir painel"),
    "cmdOpenPanel": ("Open the Chroma panel", "Abrir o painel do Chroma"),
    "cmdStartPicker": ("Pick color from page", "Capturar cor da página"),
    "cmdStartInspector": ("Inspect element colors", "Inspecionar cores do elemento"),
    # -------------------------------------------------------------- context menu
    "menuPick": ("Pick color with Chroma", "Capturar cor com Chroma"),
    "menuInspect": ("Inspect element colors", "Inspecionar cores do elemento"),
    "menuPanel": ("Open Chroma panel", "Abrir painel do Chroma"),
    # ------------------------------------------------------------------- common
    "copy": ("Copy", "Copiar"),
    "copied": ("Copied", "Copiado"),
    "copyHex": ("Copy $1", "Copiar $1"),
    "copyFailed": ("Couldn't copy", "Não foi possível copiar"),
    "cssCopied": ("CSS copied", "CSS copiado"),
    "remove": ("Remove", "Remover"),
    "clear": ("Clear", "Limpar"),
    "confirmQ": ("Confirm?", "Confirmar?"),
    "background": ("Background", "Fundo"),
    "text": ("Text", "Texto"),
    "border": ("Border", "Borda"),
    "gradient": ("Gradient", "Gradiente"),
    "recent": ("Recent", "Recentes"),
    "loading": ("Loading…", "Carregando…"),
    "colorsOne": ("$1 color", "$1 cor"),
    "colorsMany": ("$1 colors", "$1 cores"),
    "eyedropper": ("Eyedropper", "Conta-gotas"),
    "eyedropperPanel": ("Eyedropper + panel", "Conta-gotas + painel"),
    "panel": ("Panel", "Painel"),
    "paletteEmpty": ("Your palette is empty", "Sua paleta está vazia"),
    "paletteAlreadyEmpty": ("Your palette is already empty", "Sua paleta já está vazia"),
    "paletteCleared": ("Palette cleared", "Paleta limpa"),
    "shortcutsByChrome": ("Shortcuts are managed by Chrome", "Atalhos gerenciados pelo Chrome"),
    # -------------------------------------------------------------------- popup
    "shortcuts": ("Shortcuts", "Atalhos"),
    "settings": ("Settings", "Configurações"),
    "sections": ("Chroma sections", "Seções do Chroma"),
    "tabCapture": ("Pick", "Capturar"),
    "tabPalette": ("Palette", "Paleta"),
    "tabGradient": ("Gradient", "Gradiente"),
    "tabPage": ("Page", "Página"),
    "restrictedBanner": (
        "Chrome blocks Chroma on this page. Internal pages (chrome://), the Chrome Web Store, PDFs and extension pages can't be captured.",
        "O Chrome bloqueia o Chroma nesta página. Páginas internas (chrome://), a Chrome Web Store, PDFs e páginas de extensões não podem ser capturadas.",
    ),
    "restrictedBannerFile": (
        "Chroma can't read local files yet. Open chrome://extensions → Chroma → Details, enable “Allow access to file URLs” and reload this page.",
        "O Chroma ainda não pode ler arquivos locais. Abra chrome://extensions → Chroma → Detalhes, ative “Permitir acesso a URLs de arquivo” e recarregue esta página.",
    ),
    "fileAccessToast": (
        "Enable “Allow access to file URLs” in the extension details",
        "Ative “Permitir acesso a URLs de arquivo” nos detalhes da extensão",
    ),
    "copyColor": ("Copy color", "Copiar cor"),
    "copyCurrentColor": ("Copy current color", "Copiar cor atual"),
    "currentColor": ("Current color", "Cor atual"),
    "copyValue": ("Copy value", "Copiar valor"),
    "saveToPalette": ("Save to palette", "Salvar na paleta"),
    "savedToPalette": ("Saved to palette", "Salvo na paleta"),
    "colorFormat": ("Color format", "Formato de cor"),
    "formatTitle": ("$1 format ($2)", "Formato $1 ($2)"),
    "wcagContrast": ("WCAG contrast", "Contraste WCAG"),
    "onBlack": ("on black", "em preto"),
    "onWhite": ("on white", "em branco"),
    "pickFromPage": ("Pick from page", "Capturar da página"),
    "pickFromPageTitle": ("Pick color from page ($1)", "Capturar cor da página ($1)"),
    "inspectElement": ("Inspect element", "Inspecionar elemento"),
    "analyzePage": ("Analyze page", "Analisar página"),
    "viewPalette": ("View palette", "Ver paleta"),
    "recentEmpty": ("Colors you pick show up here.", "As cores que você capturar aparecem aqui."),
    "tipTitle": ("Formats at your fingertips", "Formatos na ponta dos dedos"),
    "tipBody": (
        'With the eyedropper open, press <kbd class="kbd">1</kbd>–<kbd class="kbd">5</kbd> to copy as HEX, RGB, HSL, OKLCH or CMYK.',
        'Com o conta-gotas aberto, use <kbd class="kbd">1</kbd>–<kbd class="kbd">5</kbd> para copiar em HEX, RGB, HSL, OKLCH ou CMYK.',
    ),
    "yourPalette": ("Your palette", "Sua paleta"),
    "copyCss": ("Copy CSS", "Copiar CSS"),
    "copyPaletteCss": ("Copy palette as CSS", "Copiar paleta como CSS"),
    "exportCss": ("Export .css", "Exportar .css"),
    "exportPalette": ("Export palette", "Exportar paleta"),
    "clearPalette": ("Clear palette", "Limpar paleta"),
    "noSavedColors": ("No saved colors", "Nenhuma cor salva"),
    "noSavedColorsBody": (
        "Pick a color with the eyedropper or add one manually below.",
        "Capture uma cor com o conta-gotas ou adicione manualmente abaixo.",
    ),
    "addColor": ("Add color", "Adicionar cor"),
    "paletteFootnote": ("Click a swatch to copy · hover to delete.", "Clique em uma amostra para copiar · passe o mouse para excluir."),
    "clickToSave": ("click to save", "clique para salvar"),
    "paletteRecentEmpty": ("Your latest picks show up here.", "As últimas capturas aparecem aqui."),
    "saveHexToPalette": ("Save $1 to palette", "Salvar $1 na paleta"),
    "saveHex": ("Save $1", "Salvar $1"),
    "colorMovedTop": ("Color moved to the top of the palette", "Cor movida para o topo da paleta"),
    "colorAdded": ("Color added to palette", "Cor adicionada à paleta"),
    "colorRemoved": ("Color removed", "Cor removida"),
    "presets": ("Presets", "Prontos"),
    "type": ("Type", "Tipo"),
    "gradientType": ("Gradient type", "Tipo de gradiente"),
    "angle": ("Angle", "Ângulo"),
    "startColor": ("Start color", "Cor inicial"),
    "endColor": ("End color", "Cor final"),
    "start": ("Start", "Início"),
    "end": ("End", "Fim"),
    "random": ("Random", "Aleatório"),
    "gradientCopied": ("Gradient copied", "Gradiente copiado"),
    "gradientNamed": ("Gradient $1", "Gradiente $1"),
    "newColorPair": ("New color pair", "Novo par de cores"),
    "presetSunset": ("Sunset", "Pôr do sol"),
    "presetOcean": ("Ocean", "Oceano"),
    "presetNeon": ("Neon", "Neon"),
    "presetRose": ("Rosé", "Rosé"),
    "presetMint": ("Mint", "Menta"),
    "reload": ("Reload", "Recarregar"),
    "reloadPage": ("Reload page", "Recarregar página"),
    "pageNotAccessible": ("Page not accessible", "Página não acessível"),
    "pageNotAccessibleBody": (
        "Chrome blocks extensions on internal pages, the Chrome Web Store, PDFs and extension pages.",
        "O Chrome bloqueia extensões em páginas internas, na Chrome Web Store, em PDFs e em páginas de extensões.",
    ),
    "pageNotAccessibleFileBody": (
        "Allow access to file URLs in chrome://extensions → Chroma → Details, then reload the page.",
        "Libere o acesso a URLs de arquivo em chrome://extensions → Chroma → Detalhes e recarregue a página.",
    ),
    "pageColors": ("Page colors", "Cores da página"),
    "analyze": ("Analyze", "Analisar"),
    "reading": ("Reading…", "Lendo…"),
    "readingStyles": ("Reading page styles…", "Lendo os estilos da página…"),
    "discoverTitle": ("Discover the site's palette", "Descubra a paleta do site"),
    "discoverBody": (
        "Chroma reads the computed colors of every element and ranks the most used ones.",
        "O Chroma lê as cores computadas dos elementos e ranqueia as mais usadas.",
    ),
    "saveTopColors": ("Save top colors to palette", "Salvar principais na paleta"),
    "readyToPick": ("Ready to pick", "Pronto para capturar"),
    "pickLower": ("pick", "capturar"),
    "cancelLower": ("cancel", "cancelar"),
    "openAsExtension": ("Open as an extension to pick colors", "Abra como extensão para capturar"),
    "pageCantCapture": ("This page can't be captured", "Esta página não permite captura"),
    "cantStartHere": ("Couldn't start on this page", "Não foi possível iniciar nesta página"),
    "pageFallback": ("Page", "Página"),
    "labelCopied": ("$1 copied", "$1 copiado"),
    "copyLabelHex": ("Copy $1 $2", "Copiar $1 $2"),
    "colorsFound": ("$1 colors found", "$1 cores encontradas"),
    "openRegularSite": ("Open a regular website to analyze", "Abra um site comum para analisar"),
    "cantAnalyze": ("Couldn't analyze this page", "Não foi possível analisar esta página"),
    "settingsInExtension": ("Settings are available in the extension", "Configurações disponíveis na extensão"),
    "shortcutsHint": ("Shortcuts: ⌥⇧P and ⌥⇧I", "Atalhos: ⌥⇧P e ⌥⇧I"),
    "paletteExported": ("Palette exported", "Paleta exportada"),
    "clickAgainToClear": ("Click again to clear the palette", "Clique novamente para limpar a paleta"),
    "pageUpdated": ("Page updated", "Página atualizada"),
    "colorsSaved": ("$1 colors saved to palette", "$1 cores salvas na paleta"),
    "colorsAlreadySaved": ("These colors are already in your palette", "Essas cores já estão na paleta"),
    "cantLoad": ("Couldn't load Chroma", "Não foi possível carregar o Chroma"),
    # ------------------------------------------------------------------ options
    "optionsTitle": ("Chroma — Settings", "Chroma — Configurações"),
    "sectionsNav": ("Sections", "Seções"),
    "navAppearance": ("Appearance", "Aparência"),
    "navCapture": ("Capture", "Captura"),
    "navShortcuts": ("Shortcuts", "Atalhos"),
    "navData": ("Data", "Dados"),
    "navAbout": ("About", "Sobre"),
    "extensionActive": ("Extension active", "Extensão ativa"),
    "crumbSettings": ("settings", "configurações"),
    "editShortcuts": ("Edit shortcuts", "Editar atalhos"),
    "optionsHeroTitle": ("Settings", "Configurações"),
    "optionsHeroBody": (
        "Adjust how Chroma picks, saves and displays colors. Changes apply instantly.",
        "Ajuste como o Chroma captura, salva e exibe cores. As mudanças são aplicadas na hora.",
    ),
    "secAppearance": ("01 · Appearance", "01 · Aparência"),
    "themeTitle": ("Interface theme", "Tema da interface"),
    "themeBody": ("Choose how the popup, the inspector and this page look.", "Escolha como o popup, o inspetor e esta página aparecem."),
    "themeDark": ("Dark", "Escuro"),
    "themeDarkNote": ("Dokploy default", "padrão Dokploy"),
    "themeLight": ("Light", "Claro"),
    "themeLightNote": ("for bright rooms", "para ambientes claros"),
    "themeSystem": ("System", "Sistema"),
    "themeSystemNote": ("follows your OS", "segue o SO"),
    "secCapture": ("02 · Capture", "02 · Captura"),
    "behaviorTitle": ("Behavior", "Comportamento"),
    "behaviorBody": (
        "Set the default format, the zoom and what happens after each pick.",
        "Defina o formato padrão, a ampliação e o que acontece depois de cada captura.",
    ),
    "iconActionTitle": ("Icon click action", "Ação ao clicar no ícone"),
    "iconActionBody": (
        "What happens when you click the Chroma icon. With Eyedropper + panel, the panel opens and the eyedropper starts on the page.",
        "O que acontece ao clicar no ícone do Chroma. Com Conta-gotas + painel, o painel abre e o conta-gotas inicia na página.",
    ),
    "defaultFormat": ("Default format", "Formato padrão"),
    "defaultFormatBody": ("Value copied when you click with the eyedropper.", "Valor copiado ao clicar no conta-gotas."),
    "defaultFormatToast": ("Default format: $1", "Formato padrão: $1"),
    "initialZoom": ("Initial zoom", "Ampliação inicial"),
    "initialZoomBody": (
        "Magnifier zoom when the eyedropper opens. You can also adjust it with the scroll wheel.",
        "Zoom da lupa ao abrir o conta-gotas. Ajuste também com o scroll.",
    ),
    "autoCopy": ("Copy automatically", "Copiar automaticamente"),
    "autoCopyBody": ("Copies the value as soon as you pick a color.", "Copia o valor assim que você escolhe a cor."),
    "autoSave": ("Save to palette automatically", "Salvar na paleta automaticamente"),
    "autoSaveBody": (
        "Every pick is added to your palette. Inspector copies are not included.",
        "Cada captura é adicionada à sua paleta. Cópias do inspetor não entram.",
    ),
    "iconActionPanelToast": ("Icon click: open panel", "Clique no ícone: abrir painel"),
    "iconActionPickerToast": ("Icon click: eyedropper + panel", "Clique no ícone: conta-gotas + painel"),
    "secShortcuts": ("03 · Shortcuts", "03 · Atalhos"),
    "hotkeysTitle": ("Hotkeys", "Teclas rápidas"),
    "hotkeysBody": (
        "Pick without opening the panel. Shortcuts can be changed in Chrome.",
        "Capture sem abrir o painel. Os atalhos podem ser trocados no Chrome.",
    ),
    "scOpenPanel": ("Open the Chroma panel", "Abrir o painel do Chroma"),
    "scPick": ("Pick color from page", "Capturar cor da página"),
    "scInspect": ("Inspect element", "Inspecionar elemento"),
    "scCancel": ("Cancel picking", "Cancelar captura"),
    "scFormat": ("Copy a specific format", "Copiar formato específico"),
    "scInEyedropper": ("in the eyedropper", "no conta-gotas"),
    "secData": ("04 · Data", "04 · Dados"),
    "dataTitle": ("Your palette", "Sua paleta"),
    "dataBody": (
        "Everything is stored locally in your browser. Nothing is sent to any server.",
        "Tudo fica salvo localmente, no seu navegador. Nada é enviado para servidores.",
    ),
    "savedPalette": ("Saved palette", "Paleta salva"),
    "pinnedColors": ("pinned colors", "cores fixadas"),
    "latestPicks": ("latest picks", "últimas capturas"),
    "exportPaletteBody": (
        'Downloads a .css file with <span class="mono">--chroma-*</span> variables.',
        'Baixa um arquivo .css com variáveis <span class="mono">--chroma-*</span>.',
    ),
    "clearPaletteBody": ("Removes every saved color. Recent picks stay.", "Remove todas as cores salvas. Os recentes continuam."),
    "clearRecent": ("Clear recent", "Limpar recentes"),
    "clearRecentBody": ("Removes the history of recent picks.", "Remove o histórico de capturas recentes."),
    "paletteExportedFile": ("Palette exported as chroma-palette.css", "Paleta exportada como chroma-palette.css"),
    "noRecent": ("No recent picks", "Nenhuma captura recente"),
    "recentCleared": ("Recent picks cleared", "Recentes limpos"),
    "secAbout": ("05 · About", "05 · Sobre"),
    "aboutBody": ("A color picker for Chrome with the calm of an admin dashboard.", "Um color picker para Chrome com a calma de um painel de administração."),
    "aboutTagline": (
        "Eyedropper, element inspector, palette, gradients and page analysis.",
        "Conta-gotas, inspetor de elementos, paleta, gradientes e análise de página.",
    ),
    "aboutPermissions": ("Permissions:", "Permissões:"),
    "aboutInterface": ("Interface:", "Interface:"),
    "aboutInterfaceValue": ("inspired by shadcn/ui + Dokploy", "inspirada em shadcn/ui + Dokploy"),
    "aboutData": ("Data:", "Dados:"),
    "aboutDataValue": ("100% local, no telemetry", "100% locais, sem telemetria"),
    "cantLoadSettings": ("Couldn't load settings", "Não foi possível carregar as configurações"),
    # ------------------------------------------------------------------ overlay
    "ovCopied": ("Copied", "Copiado"),
    "ovCantCapture": ("— this page can't be captured", "— esta página não permite captura"),
    "ovReadFailed": ("— couldn't read the capture", "— falha ao ler a captura"),
    "ovEyedropper": ("Eyedropper", "Conta-gotas"),
    "ovMagHint": ("<b>Click</b> copies · <b>scroll</b> zooms", "<b>Clique</b> copia · <b>scroll</b> zoom"),
    "ovInspectHint": ("Clicking the element copies its background color", "Clique no elemento copia a cor de fundo"),
    "ovNoColors": ("No visible colors on this element", "Nenhuma cor visível neste elemento"),
    "ovGradientCss": ("Gradient CSS", "CSS do gradiente"),
    "ovNoBackground": ("— element has no background color", "— elemento sem cor de fundo"),
    "ovCantOpenPicker": ("— couldn't open the eyedropper", "— não foi possível abrir o conta-gotas"),
    "ovCantOpenInspector": ("— couldn't open the inspector", "— não foi possível abrir o inspetor"),
}


def entry(msg: str) -> dict:
    nums = sorted(set(int(n) for n in re.findall(r"\$(\d)", msg)))
    if not nums:
        return {"message": msg}
    out = re.sub(r"\$(\d)", lambda m: f"$P{m.group(1)}$", msg)
    return {"message": out, "placeholders": {f"p{n}": {"content": f"${n}"} for n in nums}}


def write(locale: str, idx: int) -> None:
    data = {key: entry(pair[idx]) for key, pair in M.items()}
    path = ROOT / "_locales" / locale / "messages.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{path.relative_to(ROOT)}: {len(data)} messages")


if __name__ == "__main__":
    write("en", 0)
    write("pt_BR", 1)
