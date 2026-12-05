---
name: design-system
description: Design system do Fulgoor — tokens (cor, tipografia, espaçamento, raio, movimento), primitivos Ui* e regras visuais. Use ao escrever qualquer CSS, escolher cor/espaçamento/fonte, criar ou alterar um token, criar um primitivo em layers/base, ou implementar uma tela a partir do layout.
---

# Design system Fulgoor

Fonte de verdade: `layers/base/app/assets/css/tokens.css`. Leia o arquivo antes
de estilizar algo — os comentários dizem onde cada valor aparece no layout.

## Linguagem visual (o que o layout comunica)

- **Fundo atmosférico**: gradiente vertical azul-névoa → cinza-sálvia
  (`--fg-bg-app`). Calmo, quase sensorial. Nunca branco puro de fundo.
- **Vidro**: bolhas da IA e cards de produto no chat são superfícies
  translúcidas (`--fg-surface-glass` + `backdrop-filter: blur(var(--fg-blur-glass))`).
- **Violeta = interação e marca**: chips, bolha do usuário, barras de nota,
  botão enviar. Se é violeta, é clicável ou é dado da marca.
- **Branco = área de ação/decisão**: composer e cards de recomendação final.
- **Preto = compromisso**: CTA primário (“Adicionar decante”). Um por card, no máximo.
- **Tipografia**: Plus Jakarta Sans. Ênfase do hero em *bold italic*
  (“uma ***descoberta***”). Rótulos de seção em CAIXA ALTA semibold pequeno.

## As três camadas de token

| Camada | Exemplo | Quem usa |
|---|---|---|
| Primitivo | `--fg-color-violet-700` | **Só** o próprio `tokens.css` |
| Semântico | `--fg-text-accent`, `--fg-surface-glass` | Componentes |
| Componente | `--fg-bubble-user-bg` | O componente específico |

Regras:
1. Componente **nunca** referencia primitivo. Se não existe semântico que
   expresse a intenção, crie o semântico — não pule a camada.
2. **Zero valor cru** em `<style>`: nada de `#hex`, `rgb()`, `px` de
   espaçamento/raio/fonte. Exceções: `0`, `1px` de borda, `100%`, valores de
   layout intrínsecos (`aspect-ratio`, `flex: 1`). O stylelint (`stylelint.config.mjs`)
   bloqueia e exige o prefixo `--fg-` em custom properties.
3. Token novo só quando o valor se repete (≥2 lugares) ou tem significado de
   produto. Valor único de um componente → token de componente, no próprio arquivo
   de tokens, na seção 3.
4. Nome descreve **intenção**, não aparência: `--fg-text-success`, não `--fg-green-text`.
5. Prefixo `--fg-` sempre (evita colisão com libs).

## Acessibilidade de cor (não negociável)

O layout tem dois pontos que **falham** contraste; os tokens já corrigem:

- “MATCH!” verde `#22b814` no branco ≈ 2.65:1 → use `--fg-text-success` (verde-700).
  O verde original fica só como decorativo (ícone, borda).
- Placeholder/texto muted roxo-acinzentado claro → `--fg-text-muted`/`--fg-text-placeholder` escurecidos para ≥4.5:1 em branco, fog e mist-200. **Exceção:** no topo do gradiente (mist-300) muted dá 3.7:1 — ali use `--fg-text-secondary`.
- `--fg-text-decorative` (numerais 01/02/03) só em elemento `aria-hidden="true"`.

Ao introduzir combinação nova de texto/fundo, verifique contraste: texto ≥4.5:1,
texto grande (≥18.66px bold / 24px) e ícones ≥3:1. Sobre `--fg-surface-glass`,
meça contra a cor resultante (vidro sobre o gradiente), não contra o token isolado.

## Escalas

- **Espaço**: base 4px (`--fg-space-1..16`). Gutter lateral = `--fg-gutter` (16).
  Entre mensagens: `--fg-space-4`. Entre blocos de seção: `--fg-space-8`.
- **Raio**: imagem `md`, card `lg`, bolha/card branco `xl`, composer `2xl`, chip/CTA `pill`.
  Elemento interno usa raio menor que o contêiner (raio interno = externo − padding).
- **Tipo**: corpo de mensagem = `md` (15). Nunca abaixo de `xs` (12). Hero usa `2xl` fluido.
  Inputs ≥16px de fonte efetiva no iOS para não dar zoom — o composer usa `--fg-font-size-md`
  *e* `font-size: max(16px, ...)` no `<textarea>`.
- **Toque**: todo alvo interativo ≥ `--fg-tap-target` (44px), mesmo que o visual seja menor
  (use padding ou pseudo-elemento para ampliar a área).
- **Movimento**: hover/press `fast`, entrada de mensagem `base` + `ease-enter`,
  barras de nota `slow`. `prefers-reduced-motion` zera durações automaticamente —
  então **sempre** use os tokens de duração, nunca `ms` crus.

## Primitivos `Ui*` (layers/base/app/components/ui)

Inventário alvo, derivado das telas (✅ = existe). Crie sob demanda, não antecipadamente.
Vitrine para revisão visual: rota `/ui` (`app/pages/ui.vue`) — adicione cada primitivo novo nela.

| Componente | Variantes / notas |
|---|---|
| `UiButton` ✅ | `variant: primary (preto) \| soft (violeta) \| ghost`, `size: sm\|md\|lg`, `block`, `loading`, `to` (vira link), slots `leading`/`trailing` |
| `UiIconButton` ✅ | Exige `label` (vira `aria-label`). `icon`, `variant: ghost \| soft`, `to`, `badge` (contagem entra no nome acessível: “Carrinho, 2 itens”). Sempre 44px |
| `UiChip` ✅ | Resposta rápida (sem `selected`) ou filtro (com `selected` → `aria-pressed` + check). `to` |
| `UiChipGroup` | Scroll horizontal com snap ou wrap; `role="group"` + label |
| `UiCard` ✅ | `surface: glass \| raised \| sunken`, `padding: none\|sm\|md\|lg`, `as`, `interactive` (+ `.stretched-link`) |
| `UiMeter` ✅ | Barra de nota (Doçura etc.). `value 0–1`, `label`, `hideLabel`, `valueText`; `role="meter"` |
| `UiAvatar` ✅ | `variant: assistant` (orbe gradiente), `size: sm (24) \| md (32)`. Decorativo salvo com `label` |
| `UiImage` ✅ | Wrapper de `<NuxtImg>`: `src` (`null` → fallback), `alt` obrigatório (`''` = decorativa), `ratio: 1/1 \| 4/3 \| 16/9` obrigatório, `radius`, `sizes`, `priority` (eager). Skeleton enquanto carrega, fallback em erro. Nunca use `<NuxtImg>` direto |
| `UiSkeleton` ✅ | `shape: rect \| text \| circle`; tamanho vem do pai. `aria-hidden` (o contêiner marca `aria-busy`). Para em reduced-motion |
| `UiPrice` ✅ | `cents` inteiro → BRL via `formatCurrency`. `size: md \| lg`. Fracionado não renderiza (erro no console). Nunca formatar preço na mão |
| `UiSectionLabel` ✅ | “COMO FUNCIONA”, “NOTAS”, “OCASIÃO”. `as: h2 \| h3 \| p` |
| `UiIcon` ✅ | Wrapper de `<Icon>` (`@nuxt/icon`, set **Lucide** apenas: `name` tipado `lucide:*`). Decorativo por padrão (`aria-hidden`); com `label` vira `role="img"` |

Um primitivo `Ui*` **não conhece domínio**: nada de `product`, `message`, `kit`
nas props. Se precisa saber o que é um perfume, pertence a `catalog`.

## Responsivo

Só existem layouts mobile (393 px). Tablet e desktop seguem a proposta da MIR-58
**(aguardando aprovação; as telas já seguem)**.

### Faixas

| Faixa | Largura | Media query |
|---|---|---|
| Mobile | até 767 px | estilo base, sem query |
| Tablet | 768 a 1023 px | `@media (min-width: 768px)` |
| Desktop | 1024 px ou mais | `@media (min-width: 1024px)` |

Mobile-first: nunca `max-width` em media query. Custom properties não funcionam em media
query, então os valores 768/1024 são os únicos números crus permitidos ali.
Em JS, use `useMediaQuery('(min-width: 1024px)')` — mas prefira CSS: layout que muda só
com media query não pisca na hidratação.

### Por tela

- **Header:** desktop = logo à esquerda, links à direita (Como funciona, Minhas conversas,
  carrinho). Hambúrguer só abaixo de 1024 px.
- **Conversa:** coluna única centralizada, `--fg-width-thread` (720 px). Respostas ricas
  até `--fg-width-rich` (960 px). Carrossel vira grade com até 3 cards visíveis e setas;
  comparação mostra até 3 lado a lado.
- **Composer:** fixo no rodapé da coluna. Enter envia, Shift+Enter quebra linha, Esc interrompe.
- **Home:** os 3 cards do seletor de sensação visíveis sem rolagem; chips quebram linha;
  "Como funciona" em 3 colunas.
- **Detalhe:** 2 colunas (imagem fixa à esquerda, informações à direita), até
  `--fg-width-page` (1120 px).
- **Kit:** grade de 2 colunas e resumo fixo à direita (total, crédito, ação principal).
  No mobile, o resumo vira barra fixa no rodapé.
- **Interação:** hover em tudo que é clicável (só em `@media (hover: hover)`); foco por
  teclado sempre visível.

## Fluxo: implementar uma tela do layout

1. Mapeie cada elemento → primitivo `Ui*` existente → componente de contexto.
2. Liste valores do layout que não batem com token. Para cada um: arredonde para
   o token mais próximo (padrão) ou justifique um novo token.
3. Só então escreva o componente. Valores “quase iguais” (15 vs 16px) são ruído
   do layout, não intenção — use a escala.

## Tema

Hoje só existe o tema claro. Para tema escuro futuro, sobrescreva **apenas a
camada semântica** em `[data-theme="dark"]`. Se um componente precisar mudar
algo no dark, é sinal de que estava usando primitivo — corrija.
