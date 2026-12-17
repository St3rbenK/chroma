# Chroma

Conta-gotas, inspetor de cores, paleta e gerador de gradientes para o Chrome — com uma interface dark, limpa e no padrão de ferramentas como o Dokploy.

> Manifest V3 · Chrome 111+ · Interface em pt-BR

---

## Recursos

**Conta-gotas com lupa**
- Clique no ícone abre direto o conta-gotas (ou o painel, à sua escolha nas configurações)
- Lupa ampliada com zoom ajustável pelo scroll (padrão 12×)
- Prévia em tempo real dos formatos HEX, RGB, HSL, OKLCH e CMYK
- Teclas `1`–`5` copiam o formato correspondente; clique copia o formato padrão
- `Esc` cancela a qualquer momento

**Inspetor de elemento**
- Destaca o elemento sob o cursor com nome da tag e dimensões
- Lista fundo, texto, borda e gradiente com amostra visual
- Clique em qualquer linha copia o valor; clique no elemento copia a cor de fundo

**Paleta e recentes**
- Paleta persistente com até 64 cores e histórico das 12 últimas capturas
- Cópia com um clique, remoção individual e exportação em CSS (`chroma-palette.css`)

**Gradientes**
- Prévia ao vivo com tipo linear/radial, ângulo e dois stops editáveis
- Presets prontos, geração aleatória e cópia do CSS em um clique

**Análise da página**
- Extrai as cores mais usadas da página com contagem e proporção
- Identifica a base do site (fundo e texto) e permite salvar as principais na paleta

**Extras**
- Cópia automática e salvamento automático configuráveis
- Contraste WCAG calculado para preto e branco
- Temas escuro, claro ou sistema
- Menu de contexto e atalhos de teclado

---

## Instalação

1. Baixe ou clone este repositório.
2. Abra `chrome://extensions` no Chrome.
3. Ative o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e selecione a pasta `Chroma`.
5. Fixe o ícone na barra de ferramentas para acesso rápido.

Não é necessário build, bundler ou instalação de dependências.

---

## Como usar

### Ícone na barra

Por padrão, **clicar no ícone do Chroma** inicia o conta-gotas direto na página ativa. Se preferir, mude em **Configurações → Ação ao clicar no ícone** para abrir o painel completo em uma janela própria.

O painel também pode ser aberto pelo atalho `Alt+Shift+C` ou pelo menu de contexto da página. Ele funciona nas mesmas abas do antigo popup:

### Abas do painel

| Aba | O que faz |
| --- | --- |
| **Capturar** | Cor atual, formatos, contraste, conta-gotas, inspetor e análise |
| **Paleta** | Cores salvas, adicionar cor manualmente, exportar e limpar |
| **Gradiente** | Montar, testar e copiar gradientes |
| **Página** | Analisar as cores do site e salvar as principais |

### Atalhos

| Atalho | Ação |
| --- | --- |
| Clique no ícone | Inicia o conta-gotas (padrão) ou abre o painel |
| `Alt+Shift+C` | Abrir o painel do Chroma |
| `Alt+Shift+P` | Iniciar o conta-gotas na página |
| `Alt+Shift+I` | Iniciar o inspetor de elemento |
| `1`–`5` | Copiar formato na lupa (HEX, RGB, HSL, OKLCH, CMYK) |
| Scroll | Ajustar o zoom da lupa |
| `Esc` | Cancelar captura/inspeção |

Os atalhos podem ser personalizados em `chrome://extensions/shortcuts`.

### Menu de contexto

Clique com o botão direito em qualquer página para acessar **Capturar cor com Chroma**, **Inspecionar cores do elemento** e **Abrir painel do Chroma**.

---

## Configurações

Abra as opções pelo ícone de engrenagem no popup ou em `chrome://extensions` → **Detalhes** → **Opções da extensão**.

- **Ação ao clicar no ícone:** iniciar o conta-gotas (padrão) ou abrir o painel
- **Tema:** escuro, claro ou seguir o sistema
- **Formato padrão:** HEX, RGB, HSL, OKLCH ou CMYK
- **Ampliação inicial:** 4× a 24×
- **Copiar automaticamente:** copia o valor ao escolher uma cor
- **Salvar automaticamente:** adiciona capturas à paleta (exceto capturas do inspetor)
- **Dados:** exportar a paleta em CSS, limpar paleta ou recentes com confirmação
- **Atalhos:** link direto para a página de atalhos do Chrome

---

## Privacidade e permissões

O Chroma funciona inteiramente no seu navegador. **Nenhum dado é enviado para servidores**, não há analytics, telemetria ou requisições de rede.

| Permissão | Por quê |
| --- | --- |
| `activeTab` | Acessar a página atual somente quando você aciona a extensão |
| `scripting` | Injetar o overlay do conta-gotas/inspetor sob demanda |
| `storage` | Guardar configurações, paleta e recentes localmente |
| `contextMenus` | Adicionar os itens ao menu de contexto |
| `clipboardWrite` | Copiar valores de cor para a área de transferência |

A captura de tela usa `chrome.tabs.captureVisibleTab` apenas durante o conta-gotas. Os pixels são processados em memória; somente o valor da cor escolhida é salvo.

---

## Estrutura do projeto

```
Chroma/
├── manifest.json              # Manifest V3
├── icons/                     # Ícones 16/32/48/128 e logo SVG
├── src/
│   ├── background.js          # Service worker: captura, storage, menus, comandos
│   ├── content/
│   │   └── content.js         # Overlay: conta-gotas, inspetor, análise da página
│   ├── popup/
│   │   ├── popup.html         # Estrutura do popup (400×590)
│   │   ├── popup.css          # Estilos específicos do popup
│   │   └── popup.js           # Lógica das abas e interações
│   ├── options/
│   │   ├── options.html       # Página de configurações
│   │   ├── options.css        # Layout sidebar + conteúdo
│   │   └── options.js         # Persistência e ações de dados
│   └── shared/
│       ├── color.js           # Conversões, parsing, contraste e formatos
│       ├── icons.js           # Sprite de ícones SVG
│       └── theme.css          # Tokens e componentes compartilhados
└── tools/
    ├── make-icons.py          # Gera os ícones PNG e o logo SVG
    └── overlay-harness.html   # Página de teste do overlay sem extensão
```

### Publicação na Chrome Web Store

Os materiais de envio ficam em `store/`:

- `store/privacy-policy.html` — política de privacidade pronta para publicar (troque o e-mail de contato)
- `store/listing.md` — textos da ficha, descrições e justificativas de permissões
- `store/CHECKLIST.md` — passo a passo de envio, incluindo taxa, DSA e prints
- `store/assets/` — screenshots 1280×800, tile promocional e marquee
- `dist/chroma-1.1.0.zip` — pacote final com `manifest.json` na raiz

---

## Desenvolvimento

### Prévia do popup e das opções

O popup e as opções detectam a ausência das APIs do Chrome e exibem dados de demonstração (`?preview=1`).

```bash
cd Chroma
python3 -m http.server 4173
```

- Popup: `http://127.0.0.1:4173/src/popup/popup.html?preview=1`
- Painel: `http://127.0.0.1:4173/src/popup/popup.html?preview=1&panel=1`
- Abas: `?preview=1&tab=capture|palette|gradient|page`
- Opções: `http://127.0.0.1:4173/src/options/options.html`

### Testar o overlay

`tools/overlay-harness.html` simula as APIs do Chrome e carrega `src/content/content.js` em uma página de teste:

- `?mode=pick` abre o conta-gotas
- `?mode=inspect` abre o inspetor

### Ícones

```bash
python3 tools/make-icons.py
```

Gera `icons/icon16.png`, `icon32.png`, `icon48.png`, `icon128.png` e `logo.svg` sem dependências externas.

### Verificações rápidas

```bash
node --check src/background.js
node --check src/content/content.js
node --check src/popup/popup.js
node --check src/options/options.js
node --check src/shared/color.js
node --check src/shared/icons.js
python3 -c "import json; json.load(open('manifest.json'))"
```

---

## Limitações

- Páginas internas do Chrome (`chrome://`, Web Store, visualizador de PDF) não permitem injeção de scripts; o popup avisa e desabilita as ações.
- A extensão atua no frame principal da página; conteúdos dentro de iframes de outros domínios não são inspecionados.
- A captura usa a área visível da aba — role a página até a região desejada antes de capturar.

---

Feito para ser rápido, preciso e agradável de usar.
