# Ficha da Chrome Web Store — Chroma

Use estes textos no **Chrome Web Store Developer Dashboard** ao cadastrar a extensão. Os campos estão na ordem do formulário.

---

## Ficha principal (pt-BR)

| Campo | Valor sugerido |
| --- | --- |
| **Nome** (máx. 45) | `Chroma — Color Picker & Eyedropper` |
| **Resumo curto** (máx. 132) | `Conta-gotas, inspetor de cores, paleta e gradientes para qualquer página. Local, privado e bonito.` |
| **Categoria** | `Ferramentas do desenvolvedor` (alternativa: `Arte e design`) |
| **Idioma** | `Português (Brasil)` |
| **Visibilidade** | `Público` (para publicar) ou `Não listado` para distribuir por link |
| **Site** (opcional) | URL do repositório ou página de apresentação |
| **E-mail de suporte** | Um e-mail real e monitorado (o mesmo da política de privacidade) |

### Descrição detalhada

```text
Chroma transforma o seu Chrome em um conta-gotas completo: capture, inspecione, organize e gere cores sem sair da página — com uma interface escura, limpa e em português.

TUDO NOS SEUS CLIQUE
• Clique no ícone na barra para iniciar o conta-gotas direto na página ativa
• Lupa ampliada que segue o cursor, com zoom ajustável pelo scroll
• Teclas 1–5 copiam o formato correspondente na hora: HEX, RGB, HSL, OKLCH ou CMYK
• Esc cancela a qualquer momento

INSPETOR DE ELEMENTO
• Destaque do elemento sob o cursor com tag e dimensões
• Fundo, texto, borda e gradiente listados com amostra visual
• Clique em qualquer valor para copiar

PALETA E RECENTES
• Paleta persistente com até 64 cores e histórico das 12 últimas capturas
• Cópia com um clique, remoção individual e exportação em CSS com variáveis --chroma-*
• Adição manual de cores em HEX

GRADIENTES
• Prévia ao vivo com tipo linear ou radial, ângulo e dois stops editáveis
• Presets prontos, geração aleatória e cópia do CSS em um clique

ANÁLISE DA PÁGINA
• Descubra as cores mais usadas do site, com contagem e proporção
• Identifica a base do site (fundo e texto) e salva as principais na paleta

EXTRAS
• Contraste WCAG calculado para preto e branco
• Temas escuro, claro ou sistema
• Configurações para conta-gotas, salvar automaticamente, formato padrão e ação do ícone
• Atalhos de teclado e menu de contexto personalizáveis

PRIVACIDADE
• 100% local: nenhum dado sai do seu navegador
• Sem servidores, sem analytics, sem telemetria, sem anúncios
• Só usa as permissões necessárias (activeTab, scripting, storage, contextMenus, clipboardWrite)

ATALHOS PADRÃO
• Alt+Shift+C abre o painel completo do Chroma
• Alt+Shift+P inicia o conta-gotas
• Alt+Shift+I inicia o inspetor de elemento
• 1–5 escolhem o formato durante a captura

Feito para desenvolvedores, designers e qualquer pessoa que precise pegar uma cor rápido sem abrir ferramentas externas.
```

---

## Ícone de privacidade e permissões (aba “Privacidade”)

### Propósito único (Single purpose)

**pt-BR:**
> Capturar, inspecionar e organizar cores de páginas da web, incluindo a geração de paletas e gradientes a partir das cores coletadas.

**English (se preferir responder em inglês):**
> Capture, inspect, and organize colors from web pages, including palette and gradient tools built from captured colors.

### Justificativa de cada permissão

**pt-BR:**

| Permissão | Justificativa |
| --- | --- |
| `activeTab` | Dá acesso temporário à aba ativa somente quando o usuário clica no ícone, usa um atalho, um item do menu de contexto ou um botão do painel, para capturar ou analisar cores. |
| `scripting` | Injeta o overlay do conta-gotas/inspetor e o leitor de estilos na aba ativa quando o usuário inicia uma captura ou análise. Executa apenas localmente. |
| `storage` | Usa `chrome.storage.local` para salvar preferências, paleta de cores, recentes, última cor e gradiente no computador do usuário. Nada é sincronizado nem enviado. |
| `contextMenus` | Adiciona ao menu de contexto os itens “Capturar cor com Chroma”, “Inspecionar cores do elemento” e “Abrir painel do Chroma”. |
| `clipboardWrite` | Copia para a área de transferência apenas o valor de cor, paleta CSS ou gradiente que o usuário pediu para copiar. |

**English:**

| Permission | Justification |
| --- | --- |
| `activeTab` | Grants temporary access to the active tab only when the user clicks the extension icon, presses a shortcut, picks a context menu item, or clicks a panel button, in order to capture or analyze colors. |
| `scripting` | Injects the eyedropper/inspector overlay and style reader into the active tab when the user starts a capture or page analysis. Runs locally only. |
| `storage` | Uses `chrome.storage.local` to keep settings, color palette, recent colors, last color, and gradient on the user's device. Nothing is synced or transmitted. |
| `contextMenus` | Adds “Capturar cor com Chroma”, “Inspecionar cores do elemento”, and “Abrir painel do Chroma” to the page context menu. |
| `clipboardWrite` | Copies only the color value, CSS palette, or gradient the user explicitly asked to copy to the clipboard. |

### Código remoto

- “Você está usando código remoto?” → **Não**
- A extensão carrega somente arquivos empacotados (JS, CSS, HTML, SVG e PNG locais).

### Uso de dados (Data usage)

- **Não coleta dados do usuário.** Deixe desmarcadas todas as categorias de dados (informações pessoais, saúde, financeiras, autenticação, comunicações, localização, histórico, atividade do usuário, conteúdo de sites).
- Marque as certificações exigidas:
  - Não vender nem transferir dados para terceiros que não sejam os usos aprovados.
  - Não usar nem transferir dados para fins não relacionados ao propósito único.
  - Não usar nem transferir dados para conceder crédito ou determinar elegibilidade.

---

## Instruções para revisão (Test instructions — opcional, recomendado)

```text
1. Instale a extensão e abra qualquer site comum (por exemplo, https://example.com).
2. Clique no ícone do Chroma na barra: o conta-gotas deve abrir diretamente na página, com a lupa seguindo o cursor. Clique para copiar a cor e pressionar Esc para cancelar.
3. Pressione Alt+Shift+C (ou clique no ícone com a opção “Abrir painel” nas configurações) para abrir o painel completo.
4. No painel, explore as abas Capturar, Paleta, Gradiente e Página. Em “Página”, clique em “Analisar” para ver as cores mais usadas do site.
5. Clique com o botão direito em qualquer página para ver os itens “Capturar cor com Chroma”, “Inspecionar cores do elemento” e “Abrir painel do Chroma”.
6. Nenhum login ou dado externo é necessário; a extensão não faz requisições de rede.
```

---

## Recursos visuais

Arquivos em `store/assets/`:

| Recurso | Arquivo | Especificação |
| --- | --- | --- |
| Ícone da loja | `icon128.png` (cópia de `icons/icon128.png`) | 128×128 PNG |
| Screenshot 1 — Conta-gotas | `screenshots/01-conta-gotas-1280x800.png` | 1280×800 PNG |
| Screenshot 2 — Painel completo | `screenshots/02-painel-1280x800.png` | 1280×800 PNG |
| Screenshot 3 — Paleta e gradientes | `screenshots/03-paleta-gradientes-1280x800.png` | 1280×800 PNG |
| Screenshot 4 — Análise de página | `screenshots/04-analise-pagina-1280x800.png` | 1280×800 PNG |
| Screenshot 5 — Configurações | `screenshots/05-configuracoes-1280x800.png` | 1280×800 PNG |
| Tile promocional | `promo-tile-440x280.png` | 440×280 PNG |
| Marquee (opcional) | `promo-marquee-1400x560.png` | 1400×560 PNG |

### Legendas sugeridas para as screenshots

1. **Conta-gotas preciso** — clique no ícone e capture qualquer cor da página, com lupa ampliada e cinco formatos.
2. **Painel completo** — cor atual, contraste WCAG, conta-gotas, inspetor e análise em uma janela só.
3. **Paleta e gradientes** — salve cores, exporte CSS e monte gradientes prontos para copiar.
4. **Análise de página** — descubra as cores mais usadas do site, com fundo e texto base em destaque.
5. **Configurações** — escolha tema, formato padrão, zoom e se o clique no ícone abre o conta-gotas ou o painel.
