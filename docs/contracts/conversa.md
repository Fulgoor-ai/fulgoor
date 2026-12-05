# Contrato da conversa

Contrato compartilhado entre o backend (Qwen, MIR-99) e o frontend (MIR-68, MIR-71, MIR-72).
Definido na MIR-63. Uma definição só, usada pelo servidor e pelo cliente:

- `layers/conversation/shared/schemas/message.ts` — `Message`, `MessagePart`, entrada da rota
- `layers/conversation/shared/schemas/stream.ts` — eventos do stream e erro da API
- Tipos TS em `layers/conversation/shared/types/` (saem do schema com `z.infer`)
- Perfume: `ProductSummary` de `#catalog/schemas/product`. **Provisório** até a MIR-61:
  o arquivo segue os nomes da MIR-61 e é substituído por ela.

O servidor simulado (`layers/conversation/server/scenarios/`) é o exemplo acordado. A MIR-99
troca a fonte pelo Qwen **na mesma rota, sem mudar os eventos**.

## Rota

`POST /api/conversation/[id]/messages`

```json
{
  "text": "Gosto de perfumes frescos para a academia",
  "history": [
    { "role": "user", "text": "oi" },
    { "role": "assistant", "text": "Oi! Me conta como você quer se sentir…" }
  ]
}
```

| Campo | Regra |
|---|---|
| `text` | 1 a 1000 caracteres depois do `trim`. Só espaços é inválido. |
| `history` | Opcional. Até 40 turnos anteriores, só o texto. O servidor não guarda nada. |

Resposta `200`: `text/event-stream`. Cada evento é uma linha `data:` com um JSON (o tipo vem
no campo `type`, não em `event:`). Exemplo:

```
data: {"type":"message-start","messageId":"msg_…","createdAt":"2026-12-05T10:00:00.000Z"}

data: {"type":"part-start","index":0,"part":{"type":"text","text":""}}

data: {"type":"text-delta","index":0,"delta":"Separei três "}

data: {"type":"part-complete","index":0}

data: {"type":"part-start","index":1,"part":{"type":"product-carousel","products":[…]}}

data: {"type":"part-complete","index":1}

data: {"type":"message-complete","messageId":"msg_…"}
```

Resposta `400` (antes do stream abrir), sempre em português:

```json
{ "code": "validation_error", "message": "Escreva uma mensagem." }
```

### Só na simulação

| Query | Efeito |
|---|---|
| `?scenario=<id>` | Força um cenário (testes e QA). Sem ele, o cenário sai da palavra-chave. |
| `?delay=<ms>` | Atraso entre eventos, de 0 a 2000. Padrão 35 ms. Zero nos testes. |

## Eventos

| `type` | Campos | Significado |
|---|---|---|
| `message-start` | `messageId`, `createdAt` | A resposta começou. A bolha sai de `pending` para `streaming`. |
| `part-start` | `index`, `part` | Nova parte na posição `index`. Partes ricas chegam **inteiras** aqui; `text` chega vazio. |
| `text-delta` | `index`, `delta` | Pedaço de texto a concatenar na parte `text` de `index`. |
| `part-complete` | `index` | A parte terminou. |
| `message-complete` | `messageId` | A resposta terminou. Bolha `complete`. |
| `error` | `code`, `message`, `retryable` | A resposta foi cortada. O que já chegou **fica**. Bolha `error`. Último evento. |

Regras:

- Todo stream começa com `message-start` e termina com `message-complete` **ou** `error`.
- Stream que fecha sem nenhum dos dois é tratado pelo cliente como `network` (interrompido).
- Evento que não passa no schema é descartado pelo cliente com aviso no console. A conversa segue.
- Uma parte com `type` desconhecido falha no schema (e é descartada).

## Partes (`MessagePart`)

| `type` | Conteúdo |
|---|---|
| `text` | `text` |
| `product-carousel` | `products: ProductSummary[]` (1 ou mais), com apresentações, preço em centavos e `availability`. A UI vai do card para "Escolher decant" sem buscar outra coisa. |
| `product-comparison` | `products: ProductComparison[]` (2 ou mais) = `ProductSummary` + `profile` (`sweetness`, `freshness`, `intensity`, `longevity`, de 0 a 1). |
| `suggestions` | `items: { id, label, prompt?, kind? }[]`. `kind: 'action'` dispara um fluxo (ex.: "Comparar fragrâncias"). |
| `mood-picker` | `options: { id, label, description?, prompt }[]`. |

Toda resposta completa termina com um próximo passo: `suggestions`, `mood-picker` ou cards.

## Códigos de erro

| `code` | `retryable` | Quando |
|---|---|---|
| `provider_timeout` | `true` | O provedor de IA demorou demais. |
| `rate_limited` | `true` | Limite de requisições do provedor ou do visitante. |
| `conversation_limit` | `false` | A conversa passou do limite de turnos ou de custo. Começar outra. |
| `internal` | `true` | Qualquer outra falha do servidor. |

O cliente ainda usa `network` (nunca enviado pelo servidor) para falha de conexão e stream
interrompido.

## Cenários da simulação

Escolhidos por palavra-chave (ver `pickScenario`) ou por `?scenario=`. Sem palavra-chave: `recommendation`.

| Cenário | Palavras-chave | Sequência |
|---|---|---|
| `recommendation` | (padrão) | `message-start` → texto → carrossel (3) → sugestões → `message-complete` |
| `comparison` | "compar…" | `message-start` → texto → comparação (2) → sugestões → `message-complete` |
| `no_results` | "impossível", "doce… fresc… fixação baixa" | `message-start` → texto → sugestões para relaxar critérios → `message-complete` |
| `error_midway` | só `?scenario=` | `message-start` → `part-start 0` → `text-delta`×n → `error (provider_timeout, retryable)` |
| `first_visit` | "oi", "olá", "começar", "não sei" | `message-start` → texto → `mood-picker` (Frescor, Intensidade, Personalidade) → `message-complete` |
| `budget` | "barato", "orçamento", "até R$" | `message-start` → texto → carrossel (2) → sugestões → `message-complete` |
| `refuse_first` | "não gostei", "outra opção", "não curti" | `message-start` → texto → carrossel (2) → sugestões → `message-complete` |
| `fast_delivery` | "rápido", "urgente", "amanhã", "essa semana" | `message-start` → texto → carrossel (2, só pronta entrega) → sugestões → `message-complete` |
| `sold_out` | "esgotado", "Bade'e" | `message-start` → texto → carrossel (2 alternativas) → sugestões → `message-complete` |
| `no_match` | "vegano", "sem álcool" | `message-start` → texto → sugestões → `message-complete` |

"texto" = `part-start` (text) → `text-delta`×n → `part-complete`. Cada parte rica = `part-start` → `part-complete`.

Os cenários extras (`budget` a `no_match`) são os mesmos da avaliação do Qwen (MIR-97).
