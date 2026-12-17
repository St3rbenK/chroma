# Checklist de publicação — Chroma 1.1.0

Passo a passo para publicar a extensão na Chrome Web Store. Os textos prontos para copiar e colar estão em
[`listing.md`](./listing.md); a política de privacidade está em [`privacy-policy.html`](./privacy-policy.html).

---

## 1. Antes de enviar (obrigatório)

- [x] **Dados de contato na política de privacidade:** Thiago Xavier · thiago@thothfy.com.br.
- [x] **Política hospedada no GitHub Pages:** https://st3rbenk.github.io/chroma/store/privacy-policy.html
- [ ] **Conferir o pacote:** rode `tools/package.sh` e garanta que `manifest.json` está na raiz do ZIP (sem `tools/`, `store/`, `dist/` nem `README.md`).
- [ ] **Testar a extensão carregada sem compactação** (`chrome://extensions` → modo desenvolvedor → “Carregar sem compactação” → pasta `Chroma/`):
  - Clicar no ícone com a opção padrão inicia o conta-gotas direto.
  - `Alt+Shift+C` abre o painel; `Alt+Shift+P` inicia o conta-gotas; `Alt+Shift+I` inicia o inspetor.
  - Menu de contexto mostra “Capturar cor com Chroma”, “Inspecionar cores do elemento” e “Abrir painel do Chroma”.
  - Configurações → “Ação ao clicar no ícone” alterna entre Conta-gotas e Painel e persiste após recarregar.
  - Nenhum erro no console do service worker (`chrome://extensions` → “Inspecionar views” → service worker).

---

## 2. Conta de desenvolvedor

- [ ] Acessar o [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) com a conta Google que será dona da extensão.
- [ ] Ativar a **verificação em duas etapas (2FA)** nessa conta Google (exigência da Chrome Web Store).
- [ ] Pagar a **taxa única de US$ 5** de registro de desenvolvedor, se ainda não tiver pago. Ela não é recorrente e libera até 2 extensões no início (limite sobe conforme a reputação).
- [ ] Aceitar os termos do desenvolvedor.

---

## 3. Criar o item e enviar o ZIP

- [ ] No Dashboard, clicar em **“Novo item”** e enviar `dist/chroma-1.1.0.zip`.
- [ ] Conferir se o nome exibido fica **“Chroma — Color Picker & Eyedropper”** e a versão **1.1.0**.
- [ ] Preencher a aba **“Ficha da loja”** (Store listing) com os textos de `listing.md`:
  - Nome, resumo curto (até 132 caracteres) e descrição detalhada.
  - Categoria: **Ferramentas** (ou “Desenvolvimento” se a interface permitir).
  - Idioma: **Português (Brasil)** — se quiser alcance internacional, adicione também uma ficha em inglês usando o bloco EN de `listing.md`.
  - Ícone da loja: `store/assets/icon128.png`.
  - Screenshots (1280×800), nesta ordem sugerida:
    1. `screenshots/01-conta-gotas-1280x800.png`
    2. `screenshots/02-painel-1280x800.png`
    3. `screenshots/03-paleta-gradientes-1280x800.png`
    4. `screenshots/04-analise-pagina-1280x800.png`
    5. `screenshots/05-configuracoes-1280x800.png`
  - Tile promocional: `store/assets/promo-tile-440x280.png`.
  - Marquee (opcional, aparece em destaques): `store/assets/promo-marquee-1400x560.png`.
  - Legendas: usar as de `listing.md`.

---

## 4. Aba “Privacidade” (Privacy practices)

- [ ] **Propósito único (single purpose):** colar a frase de `listing.md`.
- [ ] **Justificativa das permissões:** colar uma linha por permissão (`activeTab`, `scripting`, `storage`, `contextMenus`, `clipboardWrite`), em pt-BR ou inglês.
- [ ] **Código remoto:** marcar **“Não, não estou usando código remoto”**.
- [ ] **Uso de dados:** deixar **todas as categorias desmarcadas** — a extensão não coleta dados.
- [ ] **Certificações:** marcar as três declarações obrigatórias:
  - Não vender nem transferir dados para terceiros fora dos usos aprovados.
  - Não usar nem transferir dados para fins não relacionados ao propósito único.
  - Não usar nem transferir dados para conceder crédito ou determinar elegibilidade.
- [ ] **URL da política de privacidade:** colar a URL pública hospedada no passo 1.
- [ ] Se houver campo de “Instruções para revisão” (test instructions), usar o roteiro de `listing.md`.

---

## 5. Declaração DSA (Digital Services Act)

- [ ] Na seção de **conformidade / declaração DSA**, informar se você é **trader** (comercial) ou **non-trader** (não comercial):
  - **Non-trader:** pessoa física publicando sem atividade comercial; exige apenas dados básicos de contato e a declaração de que não é trader.
  - **Trader:** empresa ou pessoa que monetiza; exige nome/endereço comercial e verificação adicional dos dados, que aparecerão publicamente na ficha.
- [ ] Manter o e-mail de contato do desenvolvedor igual ao usado na política de privacidade.

---

## 6. Visibilidade e envio para revisão

- [ ] Em **“Visibilidade”**, escolher:
  - **Público** — aparece nas buscas e pode ser instalada por qualquer pessoa.
  - **Não listado** — só quem tem o link instala; útil para testes com usuários. Atenção: itens não listados **também passam por revisão**.
  - **Privado** — restrito a membros da organização/testadores.
- [ ] Conferir se todos os campos obrigatórios estão com check verde.
- [ ] Clicar em **“Enviar para revisão”** (Submit for review).
- [ ] Acompanhar o e-mail da conta e o status no Dashboard. O prazo costuma variar de algumas horas a poucos dias úteis; extensões simples com permissões bem justificadas tendem a ser aprovadas rápido.
- [ ] Se a revisão pedir ajustes, corrigir, gerar novo ZIP com versão atualizada em `manifest.json` (ex.: `1.1.1`) e reenviar.

---

## 7. Depois de aprovada

- [ ] Instalar pela própria ficha da Chrome Web Store em um perfil limpo do Chrome.
- [ ] Confirmar na loja: ícone novo, screenshots, descrição e link da política abrindo corretamente.
- [ ] Opcional: publicar a versão também no [Edge Add-ons](https://partner.microsoft.com/dashboard/microsoftedge) (aceita o mesmo pacote, com ajustes mínimos de conta) e no Firefox (exige manifest e APIs adaptadas).

---

## Referências rápidas

| Item | Onde está |
| --- | --- |
| Pacote final | `dist/chroma-1.1.0.zip` |
| Textos da ficha | `store/listing.md` |
| Política de privacidade | `store/privacy-policy.html` |
| Assets visuais | `store/assets/` |
| Script do pacote | `tools/package.sh` |
| Fontes das artes | `store/art/` |
