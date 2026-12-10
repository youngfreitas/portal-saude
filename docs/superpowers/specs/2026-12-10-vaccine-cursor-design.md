# Design Curto — Cursor de Vacina no Portal Saúde Ubatuba

**Tamanho da mudança:** pequena.

## Intenção e objetivo
Substituir o cursor padrão na navegação desktop do portal público **Saúde Ubatuba** por uma seringa personalizada em estilo ícone que reage visualmente ao clique (simulando o ato de clicar/injetar), reforçando a identidade temática de saúde sem prejudicar a usabilidade nem a performance.

## Objetivos, fora de escopo e anti-objetivos
- **Objetivos:**
  - Exibir cursor de seringa estilo ícone apenas em dispositivos desktop com mouse (`@media (hover: hover) and (pointer: fine)`).
  - Alternar o cursor no clique (`:active`) para uma versão de seringa pressionada/injetando (êmbolo abaixado, corpo levemente avançado na direção da ponta e micro-gota na agulha).
  - Garantir legibilidade em fundos claros (`#ffffff`/`#f8fafb`) e escuros (`#003a6e`/`#005aab`) com contorno duplo de contraste.
- **Fora de escopo:**
  - Dispositivos mobile/touch (permanecem 100% com o comportamento padrão do sistema).
  - Painel administrativo `/admin` (proposta: manter cursor nativo para produtividade na edição).
  - Animações por JavaScript ou rastreamento de ponteiro via DOM.
- **Anti-objetivos:**
  - Não atrapalhar seleção/digitação de texto (`input`, `textarea`, `contenteditable`), arraste do mapa de unidades (`grab`/`grabbing`) ou estados desabilitados (`not-allowed`).
  - Não causar latência de cursor, rolagem horizontal, quebra de layout ou violação de acessibilidade (WCAG / Axe).

## Restrições
- **Compatibilidade CSS `cursor: url(...)`:** SVGs locais em `public/assets/cursor/` com `width="32" height="32"` e `viewBox="0 0 32 32"` (tamanho universal sem clipping nos navegadores desktop) e fallback nativo (`auto` / `pointer`).
- **Precisão de clique:** ponta da agulha posicionada no canto superior esquerdo (`hotspot` `1 1`) para coincidir exatamente com o ponto clicado.
- **LGPD e performance:** 100% assets locais auto-hospedados, zero JavaScript, zero requisições externas.
- **Layout:** não adicionar wrapper que quebre `body { display: flex; flex-direction: column }` + `main { flex: 1 }` em `src/styles/foundation.css`.

## Abordagens consideradas
1. **Overlay SVG em JavaScript (`requestAnimationFrame`) + `cursor: none`** — permite animação contínua de êmbolo e deslocamento suave, mas adiciona código client e ~1 frame de latência em relação ao cursor de hardware.
2. **Cursor CSS puro (`cursor: url(...)`) trocando imagem no `:active` (Escolhida)** — zero JavaScript, latência zero do sistema operacional e manutenção mínima; em contrapartida, a transição no clique é instantânea (troca de frame) em vez de interpolada.
3. **Híbrida (cursor CSS + efeito de clique em overlay)** — movimento nativo, mas a seringa em si não altera de forma/êmbolo durante o clique.

**Escolha:** Abordagem 2, selecionada pelo usuário.

## Decisões definidas
- Ativo apenas na navegação desktop (`@media (hover: hover) and (pointer: fine)`); mobile intocado.
- Visual de seringa personalizada em estilo ícone.
- Troca para estado "clicando/injetando" durante `:active`.

## Decisões propostas para implementação
- **3 estados de SVG em `public/assets/cursor/`:**
  - `syringe-default.svg`: seringa inclinada (45°) apontando para `(1, 1)`, líquido azul/ciano da paleta do portal, êmbolo puxado.
  - `syringe-pointer.svg`: aplicada sobre links, botões e controles clicáveis — leve destaque visual (líquido/brilho mais vivo e sutil prontidão para clique) mantendo o mesmo `hotspot`.
  - `syringe-inject.svg`: aplicada no `:active` — corpo levemente avançado na direção da ponta, êmbolo empurrado até o fim e pequena gota na ponta da agulha.
- **Escopo CSS:** marcar `<main id="conteudo" data-site="public">` em `src/app/(public)/layout.tsx` e aplicar as regras em `src/styles/cursor.css` (importado por último em `src/app/layout.tsx`) usando `html:has(main[data-site="public"])`, preservando `cursor: text` em campos de entrada, `grab`/`grabbing` no mapa e `not-allowed` em controles desabilitados.
- **Verificação:** validar visualmente os SVGs, rodar `npm run typecheck`, `npm test` e conferir no navegador desktop (normal, hover em botão, clique `:active`, campo de texto e `/admin`).
