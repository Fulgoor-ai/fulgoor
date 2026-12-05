---
name: conversational-ux
description: UX da interface conversacional do Fulgoor — contrato de mensagens com partes ricas (texto, carrossel de perfumes, comparação, sugestões), streaming, composer, chips de resposta rápida, rolagem, estados de erro, acessibilidade e performance do chat. Use ao construir ou alterar qualquer coisa na conversa, adicionar um novo tipo de resposta da IA, ou mexer no composer/thread.
---

# UX conversacional

A conversa é o produto. O objetivo de cada turno é **reduzir o esforço até a
próxima decisão**: o usuário nunca deveria ter que pensar “o que eu digito agora?”.

## Princípios

1. **Sempre ofereça o próximo passo.** Toda resposta da IA termina com algo
   acionável: chips de sugestão, cards com ação, ou pergunta direta. Texto
   solto sem saída é bug de UX.
2. **Mostre, não descreva.** Se a IA fala de perfumes, eles aparecem como cards.
   Comparação aparece como barras lado a lado, não como parágrafo.
3. **Texto curto.** Bolha da IA: idealmente ≤3 frases antes de um bloco visual.
4. **Digitar é opcional.** Do zero-state ao kit, o usuário deve conseguir
   avançar só tocando em chips e cards.
5. **Nunca perca o que o usuário escreveu.** Erro de rede mantém o texto no
   composer/mensagem com “Tentar de novo”.
6. **Feedback em <100ms.** Mensagem do usuário aparece imediatamente
   (otimista); indicador de “pensando” aparece até o primeiro token.

## Contrato de mensagem

Mensagens são listas de **partes tipadas**. A UI nunca faz parse de texto
livre para decidir o que renderizar.

```ts
// layers/conversation/shared/types/message.ts
export type MessageRole = 'user' | 'assistant'
export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'error'

export interface Message {
  id: string
  role: MessageRole
  status: MessageStatus
  parts: MessagePart[]
  createdAt: string
}

export type MessagePart =
  | { type: 'text'; text: string }
  | { type: 'product-carousel'; products: ProductSummary[] }
  | { type: 'product-comparison'; products: ProductComparison[] }
  | { type: 'suggestions'; items: Suggestion[] }
  | { type: 'mood-picker'; options: MoodOption[] } // "Frescor / Intensidade / Personalidade"

export interface Suggestion {
  id: string
  label: string          // o que aparece no chip
  prompt?: string        // o que é enviado (default = label)
  kind?: 'reply' | 'action' // action = "Comparar fragrâncias": dispara fluxo, não só texto
}
```

### Registro de partes (ponto de extensão)

```ts
// layers/conversation/app/components/parts/registry.ts
export const partRegistry = {
  'text': defineAsyncComponent(() => import('./Text.vue')),
  'product-carousel': defineAsyncComponent(() => import('./ProductCarousel.vue')),
  'product-comparison': defineAsyncComponent(() => import('./ProductComparison.vue')),
  'suggestions': defineAsyncComponent(() => import('./Suggestions.vue')),
  'mood-picker': defineAsyncComponent(() => import('./MoodPicker.vue')),
} satisfies Record<MessagePart['type'], Component>
```

`ConversationMessage` itera `parts` e renderiza `<component :is="partRegistry[part.type]">`.
O `satisfies` faz o TypeScript **quebrar** se um tipo novo de parte não tiver componente.

**Adicionar um novo tipo de resposta** = (1) novo membro em `MessagePart`,
(2) novo `parts/<Tipo>.vue` (auto-registrado como `ConversationParts<Tipo>`), (3) entrada no registry, (4) teste com payload parcial.
Nenhum `if/else` em `ConversationMessage`.

Tipo desconhecido vindo do servidor (versão nova do backend): renderize nada e
registre um aviso — **nunca** quebre a thread.

Partes **renderizam** dados de outros contextos usando os componentes deles
(`parts/ProductCarousel.vue` usa `CatalogProductCard variant="compact"`), e
**traduzem eventos** em ações de conversa (`select` → abre detalhe ou envia
“Me fala mais do X”).

## Anatomia da tela

```
┌ AppHeader (menu · logo · carrinho quando kit > 0) ┐  sticky
│                                                   │
│  ConversationThread  (role="log", scroll)         │
│    mensagens + partes                             │
│                                                   │
│  ConversationSuggestions (chips do último turno)  │  acima do composer
│  ConversationComposer                             │  sticky bottom + safe-area
└───────────────────────────────────────────────────┘
```

- Chips do último turno ficam **fixos acima do composer**, não perdidos na thread.
  Chips de turnos anteriores somem (ou ficam desabilitados) — só uma rodada
  de sugestões ativa por vez.
- Zero-state (home) é a mesma tela com thread vazia: hero + `mood-picker` +
  chips + composer + “Como funciona”. Ao enviar o primeiro turno, o hero sai
  com transição e a thread assume — sem trocar de página bruscamente.

## Composer

- `<textarea>` auto-crescente (1 → ~5 linhas, depois scroll interno).
- Enter envia; Shift+Enter quebra linha. **No mobile, Enter quebra linha** e
  só o botão envia (teclado virtual não tem Shift confortável).
- Botão enviar desabilitado com texto vazio/só espaços; durante streaming vira
  **“Parar”** (aborta o stream, mantém o que já chegou).
- Placeholder é exemplo, não instrução: “Gosto de perfumes frescos, marcantes
  para a academia” — e alterna entre exemplos para ensinar o que dá para pedir.
- `font-size` ≥16px no textarea (evita zoom no iOS).
- Respeita teclado virtual: use `100dvh` e `env(safe-area-inset-bottom)`;
  o composer não pode ser coberto pelo teclado.
- `enterkeyhint="send"`, `autocomplete="off"`, `aria-label` explícito.

## Streaming

- Transporte: SSE/stream do `server/api/conversation/[id]/messages.post.ts`.
  Client consome em `useMessageStream` (um composable, um lugar).
- O servidor manda **eventos de parte**, não só tokens de texto: `part-start`,
  `text-delta`, `part-complete`, `message-complete`, `error`. Partes ricas chegam
  inteiras (cards não “digitam”).
- Enquanto `parts` está vazio e status é `pending`: mostrar indicador de digitação
  na bolha da IA (três pontos, respeitando reduced-motion).
- Parte rica ainda carregando dados (imagem) → skeleton com dimensões finais.
- `AbortController` por mensagem; cancela ao sair da página ou ao clicar “Parar”.
- Texto em streaming: atualize em lote por frame (`requestAnimationFrame`),
  não a cada token, para não engasgar em celular fraco.

## Rolagem

- Auto-scroll para o fim **só se o usuário já estava no fim** (tolerância ~80px).
  Se ele rolou para cima para reler, não puxe — mostre botão “↓ Novas mensagens”.
- Ao enviar, sempre rola para o fim.
- Ao chegar uma parte rica alta (carrossel), alinhe o **início da resposta** ao
  topo visível, não o fim — o usuário precisa ler o texto antes dos cards.
- Carrosséis horizontais: `scroll-snap-type: x mandatory`, mostram um pedaço do
  próximo card (affordance de que há mais), e funcionam com teclado (setas/Tab).

## Erros e bordas

| Situação | Comportamento |
|---|---|
| Falha de rede ao enviar | Mensagem do usuário marcada com erro + “Tentar de novo”; texto preservado |
| Stream interrompido no meio | Mantém parcial, status `error`, ação “Continuar” |
| IA sem resultado | Explica e oferece chips para relaxar critérios (“Ver opções mais doces”) |
| Mensagem vazia / só espaços | Não envia, sem toast |
| Envio duplo (toque duplo) | Bloqueia enquanto `pending` |
| Volta para conversa antiga | Restaura thread e posição de scroll; sugestões antigas desabilitadas |

## Acessibilidade

- Thread: `role="log"` + `aria-live="polite"`. Anuncie a resposta **quando
  completa**, não token a token (leitor de tela ficaria repetindo).
- Indicador de digitação: texto visualmente oculto “Fulgoor está respondendo…”.
- Cada mensagem tem autor acessível (visualmente oculto “Você disse” / “Fulgoor”).
- Após enviar, o foco **fica no composer**. Ao abrir detalhe de perfume e voltar,
  o foco volta ao card que abriu.
- Chips: `<button>`s em `role="group"` com `aria-label="Sugestões de resposta"`.

## Performance

- Partes ricas carregadas com `defineAsyncComponent` (registry acima).
- Threads longas (>50 mensagens): virtualizar ou colapsar turnos antigos.
- Imagens de produto via `<NuxtImg>` com `sizes` e `loading="lazy"`, exceto as
  do turno atual.
- Entrada de mensagem anima apenas `opacity` e `transform`.

## Tom de voz (para prompts e microcopy)

Português brasileiro, próximo e sensorial, sem jargão de perfumaria sem
explicação. Fala de **sensação e ocasião** (“refrescante, mas sem sufocar no
treino”) antes de notas técnicas. Nunca promete o que o catálogo não tem.
