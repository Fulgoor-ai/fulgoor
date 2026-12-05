---
name: nuxt-architecture
description: Estrutura de arquivos do Fulgoor por contexto de domínio usando Nuxt Layers — onde cada arquivo mora, regras de dependência entre contextos, convenções de nome, estado e server routes. Use ao criar qualquer arquivo novo, decidir onde algo pertence, criar um novo contexto/layer, mover código, ou adicionar API/estado.
---

# Arquitetura Nuxt por contexto

Cada **contexto de domínio** é uma Nuxt Layer em `layers/<contexto>`. O `app/`
raiz é só o shell que compõe contextos em páginas. Layers em `layers/` são
auto-registradas pelo Nuxt (não precisa de `extends` manual) — mas declare
`extends` explicitamente quando um contexto depende de outro, para deixar a
dependência visível.

## Mapa

```
app/                              SHELL — composição, nada de regra de negócio
  app.vue
  layouts/default.vue             header (menu, logo, carrinho) + fundo
  pages/
    index.vue                     zero-state da conversa + "Como funciona"
    conversa/[id].vue             thread ativa
    perfume/[slug].vue            detalhe
    kit.vue                       "Perfumes que esbanjam a sua personalidade"
  components/                     só peças exclusivas do shell (AppHeader, AppMenu, HowItWorks)

layers/
  base/                           DESIGN SYSTEM — sem domínio
    nuxt.config.ts                css: tokens.css + base.css (components/ui/X.vue → UiX)
    app/assets/css/tokens.css
    app/assets/css/base.css       reset, body, foco global
    app/components/ui/            UiButton, UiChip, UiMeter...
    app/composables/              useMediaQuery, useScrollAnchor... (genéricos)
    app/utils/                    formatCurrency... (puros)

  catalog/                        FRAGRÂNCIA — o que é um perfume
    app/components/               CatalogProductCard, CatalogNotes, CatalogAccord, CatalogOccasion
    app/composables/              useProduct, useProducts
    shared/types/                 Product, ProductSummary, Note, Accord, Occasion
    server/api/catalog/           products.get.ts, [slug].get.ts

  kit/                            KIT DE DECANTS — compra/teste/crédito
    nuxt.config.ts                extends: ['../catalog']
    app/components/               KitRecommendationCard, KitAddSlot, KitCartButton
    app/stores/kit.ts             useKitStore
    shared/types/

  conversation/                   CONVERSA — a experiência principal
    nuxt.config.ts                extends: ['../catalog', '../kit']
    app/components/               ConversationThread, ConversationMessage, ConversationComposer...
    app/components/parts/         um componente por tipo de parte (parts/ProductCarousel.vue)
    app/composables/              useConversation, useMessageStream
    app/stores/conversation.ts
    shared/types/                 Message, MessagePart (contrato com o backend)
    server/api/conversation/      [id]/messages.post.ts (streaming)
```

Verificado no Nuxt 4.7: `app/` é o srcDir dentro de cada layer; composables,
`utils`, stores Pinia (`app/stores`) e `shared/types` de **todas** as layers são
auto-importados.

### Armadilha: caminhos no `nuxt.config.ts` de uma layer

`~` dentro do config de uma layer **não** aponta para o `app/` daquela layer —
`components: [{ path: '~/components', prefix: 'Kit' }]` simplesmente não registra
nada, sem erro nenhum. Sempre use caminho absoluto:

```ts
components: [{ path: new URL('./app/components', import.meta.url).pathname, prefix: 'Kit' }],
alias: { '#kit': new URL('./shared', import.meta.url).pathname },
```

Depois de mexer em config de layer, confirme em `.nuxt/components.d.ts` que os
componentes aparecem com o prefixo esperado.

### Aliases de contrato

Cada contexto expõe `shared/` por um alias próprio: `#catalog`, `#kit`,
`#conversation`. Use-os em imports explícitos de tipo
(`import type { Product } from '#catalog/types/product'`) — **não** `#shared`,
que aponta só para o `shared/` da raiz. O alias deixa a dependência visível e é
verificado pelo `check-boundaries`.

## Regra de dependência

```
app  →  conversation  →  kit  →  catalog  →  base
```

- Um contexto só usa componentes/composables/tipos de contextos **à direita** dele.
- `catalog` não sabe que existe chat. `CatalogProductCard` não emite
  `"ask-about"`; emite `select`, e quem está na conversa decide o que fazer.
- `base` não importa nada de contexto. Nunca.
- Se dois contextos “precisam” um do outro, o conceito compartilhado está no
  lugar errado: desça-o para o contexto mais baixo ou para `base` (se não tiver domínio).

Como o Nuxt auto-importa tudo entre layers, a regra é garantida por **nome**:
`scripts/check-boundaries.mjs` (roda no `pnpm lint`) falha se, por exemplo,
`layers/catalog/**` mencionar `Kit*`, `useKit*`, `#kit` ou `layers/kit`.
Ao criar um novo contexto, adicione-o ao mapa `forbidden` do script.

## Convenções de nome

- Componentes: prefixo = contexto, via `components: [{ path: '~/components', prefix: '<Ctx>' }]`
  no `nuxt.config.ts` da layer — o arquivo se chama `ProductCard.vue`, o uso é
  `<CatalogProductCard>`. Primitivos: `Ui`. Shell: `App`.
- Composables: `use<Coisa>` — `useProduct`, não `useCatalogProduct` (o tipo já diz).
- Stores Pinia: `use<Ctx>Store`, um arquivo por contexto. Divida só quando passar de ~200 linhas.
- Tipos de domínio em `shared/types/` da layer dona do conceito. Nunca redeclarar
  `Product` em outro contexto — importe.
- Páginas e rotas em **português** (são URLs para o usuário). Código, nomes de
  arquivo e tipos em **inglês**.

## Onde coloco isto?

1. Precisa saber o que é um perfume/kit/mensagem? Não → `base`. Sim → continue.
2. Qual é o **dono do conceito**? Perfume → `catalog`. Decant/carrinho/crédito → `kit`.
   Mensagem/turno/sugestão → `conversation`.
3. É só composição de contextos para uma rota? → `app/pages` ou `app/components`.
4. Novo contexto de verdade (ex.: `profile` — perfil olfativo) só quando houver
   conceito próprio com tipos, estado e regras. Pasta vazia “para o futuro” não.

## Estado

- Estado de servidor (catálogo): `useFetch`/`useAsyncData` em composable do contexto,
  com `key` estável. Não duplique em store.
- Estado de sessão do usuário (kit, conversa ativa): store Pinia do contexto.
- Estado efêmero de UI (aberto/fechado): `ref` local; `useState` só se precisar
  sobreviver a navegação.
- Store não importa store de outro contexto que esteja à esquerda na cadeia.

## Server

- Rotas sob `server/api/<contexto>/` na layer dona.
- Validação de entrada com schema (zod ou valibot — escolher um no scaffold) em toda rota.
- Chaves de provedor de IA só em `runtimeConfig` privado. Nunca em `public`,
  nunca logadas.
- O contrato de mensagem (`MessagePart`) vive em `layers/conversation/shared/types`
  e é usado pelo server e pelo client — uma definição só.
