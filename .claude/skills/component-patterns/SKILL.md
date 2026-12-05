---
name: component-patterns
description: Como escrever componentes Vue reutilizáveis e escaláveis no Fulgoor — API de props/emits/slots, variantes, composição, acessibilidade, quando promover para base e checklist de revisão. Use ao criar, alterar ou revisar qualquer componente .vue, ou ao perceber duplicação entre componentes.
---

# Padrões de componente

## Três níveis

| Nível | Onde | Conhece domínio? | Exemplo |
|---|---|---|---|
| Primitivo | `layers/base/.../ui` | Não | `UiCard`, `UiMeter`, `UiChip` |
| Componente de contexto | `layers/<ctx>/.../components` | Sim, do próprio contexto | `CatalogProductCard` |
| Composição | `app/` ou `conversation/parts` | Orquestra vários contextos | `ConversationPartProductCarousel` |

Componente de contexto é **montado com primitivos**, não com CSS novo. Se
`CatalogProductCard` reimplementa borda, raio e vidro em vez de usar
`<UiCard surface="glass">`, está errado.

## Antes de criar

1. Procure: `grep -rn "<Ui\|defineProps" layers/` — já existe algo que, com
   uma prop ou slot, resolve? Estenda em vez de duplicar.
2. As telas mostram o mesmo card de perfume em **quatro** formas (chat
   compacto, chat comparação, recomendação branca, detalhe). Isso é **um**
   conceito com variações, não quatro componentes copiados:
   - `CatalogProductCard` com `variant: 'compact' | 'compare' | 'recommendation'`
     e slots (`#meta`, `#actions`) para o que muda.
   - Detalhe é página, mas reusa `CatalogNotes`, `CatalogAccords`, `CatalogOccasion`.
3. Regra de três: duplicou duas vezes → anote; terceira vez → extraia.

## API

```vue
<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'

const props = withDefaults(defineProps<{
  product: ProductSummary
  variant?: 'compact' | 'compare' | 'recommendation'
}>(), {
  variant: 'compact',
})

const emit = defineEmits<{
  select: [product: ProductSummary]
}>()

defineSlots<{
  meta?: () => any
  actions?: (props: { product: ProductSummary }) => any
}>()
</script>
```

- **Props tipadas**, com defaults. Prefira union de strings a vários booleanos
  (`variant="compare"` > `:compare="true" :compact="false"`).
- **Passe o objeto de domínio**, não 8 props soltas (`product`, não `name`, `price`, `image`...).
  Em primitivos `Ui*` é o oposto: props primitivas, nada de domínio.
- **Emita intenção, não implementação**: `select`, `add`, `remove` — o pai decide
  se navega, abre modal ou manda mensagem no chat.
- Componente **não busca dados** (sem `useFetch` dentro de card). Quem busca é
  página ou composable; componente recebe por prop. Exceção: componentes
  container explicitamente nomeados (`...Container`) — evite.
- `v-model` via `defineModel()` para inputs/seleção.
- Slots para conteúdo variável; scoped slots quando o pai precisa do dado.
- Repasse atributos: primitivos clicáveis viram `NuxtLink` quando recebem `to`
  e `<button type="button">` quando não recebem (não existe `as="NuxtLink"` — evita
  link sem destino). `$attrs` (ex.: `@click`) cai no elemento raiz.
- Card inteiro clicável: `<UiCard interactive>` + ação principal com
  `class="stretched-link"` (definida em `base.css`).
- Nada de `any` em prop pública.

## Estilo

- `<style scoped>`, só tokens semânticos (ver skill `design-system`).
- Variantes via classe modificadora ligada à prop: `:class="`card--${variant}`"`.
- Componente não define a própria margem externa — espaçamento entre irmãos é
  responsabilidade do pai (`gap` no contêiner). Isso é o que torna o componente
  reaproveitável em contextos diferentes.
- Largura: o componente preenche o contêiner (`width: 100%` ou intrínseca);
  quem limita é o pai.
- Imagens sempre com `aspect-ratio` fixo para não causar layout shift.

## Acessibilidade (todo componente)

- Elemento nativo certo: ação = `<button>`, navegação = `<NuxtLink>`. Nunca
  `<div @click>`.
- Card inteiro clicável: um único link/botão principal com pseudo-elemento
  `::after { inset: 0 }` cobrindo o card; ações secundárias acima (`z-index`).
  Não aninhe interativos.
- Ícone sem texto → `aria-label`. Ícone decorativo → `aria-hidden="true"`.
- Foco visível com `box-shadow: var(--fg-focus-ring)` em `:focus-visible`.
- Estado comunicado além da cor (selecionado = cor + ícone/peso, não só cor).
- `UiMeter` → `role="meter"` com `aria-valuenow/min/max` e `aria-label`.

## Estados que todo componente de dado precisa prever

`loading` (skeleton com mesmas dimensões), `empty`, `error` (com ação de
recuperar), e conteúdo longo (nome de perfume com 40 caracteres, preço
R$ 1.299,90). Se o layout não mostra esses estados, decida e documente no
componente — não ignore.

## Promover para `base`

Um componente de contexto vira primitivo quando: (a) é usado por ≥2 contextos
**e** (b) dá para remover todo o domínio das props. Se não dá para remover o
domínio, ele desce para o contexto mais baixo que os dois usam (ver regra de
dependência em `nuxt-architecture`).

## Testes

- Primitivos: teste de componente (vitest + `@nuxt/test-utils`) para variantes,
  emits e atributos ARIA.
- Componentes de contexto: teste do comportamento (emite `select` ao clicar,
  renderiza estado vazio), não de markup.
- Componentes de parte de mensagem: teste com payload real do contrato,
  incluindo payload incompleto (streaming).

## Checklist de revisão

- [ ] Procurei componente existente antes de criar
- [ ] Usa primitivos `Ui*` em vez de recriar estilo
- [ ] Zero valor cru no CSS; só tokens semânticos
- [ ] Sem margem externa própria
- [ ] Props tipadas, união > booleanos, emite intenção
- [ ] Não busca dados
- [ ] Elemento nativo correto, foco visível, alvo ≥44px, labels
- [ ] Estados loading/empty/error/texto longo tratados
- [ ] Respeita a regra de dependência entre contextos
