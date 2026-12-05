# Contrato do catálogo

Contrato compartilhado entre o backend (Codex: MIR-84, 86, 89, 92, 95) e o frontend (cards,
detalhe, kit e painel `/admin`). Definido na MIR-61.

- Schemas zod: `layers/catalog/shared/schemas/{product,admin,errors}.ts`. O tipo TS sai do schema
  (`z.infer`) em `shared/types/`. Outras layers importam por `#catalog/...`.
- Exemplos (8 perfumes): `layers/catalog/shared/examples/products.ts`. **Dados fictícios.**
- API simulada em memória: `layers/catalog/server/mock/`. Serve os exemplos nas rotas abaixo.
  O backend real (banco) troca a implementação **sem mudar rotas, schemas nem a UI**.

Regras gerais:

- **Preço sempre em centavos inteiros** (`priceCents`, `fromPriceCents`).
- **Quantidade de estoque e custo só no painel.** O cliente vê só `Availability`.
- **Nome da marca em `brand`, nome do perfume em `name`, concentração em `version`.**
- Todo erro: `{ "code": "...", "message": "..." }` em português (ver "Erros").

## Disponibilidade (`Availability`)

A **única** forma de a UI saber se algo pode ser comprado. União discriminada por `state`;
campo de outro estado é recusado pelo schema (`strictObject`).

| `state` | Campos | Quando | O que a UI mostra |
|---|---|---|---|
| `ready` | `dispatchDays`, `lowStock` | Há estoque. `lowStock` quando restam poucas unidades (sem a quantidade). | "Pronta entrega", envio em N dias; selo "Últimas unidades". |
| `on_order` | `leadTimeDays {min,max}`, `confirmedUntil` | Sem estoque, mas há oferta de fornecedor válida. O prazo já soma fornecedor + envase + transporte. | "Encomenda: chega em min–max dias". Cobrança normal. |
| `interest_list` | `lotMinimum` | Sem estoque e sem oferta, mas depende de formar lote. **Sem cobrança.** | "Entrar na lista de interesse" (contato + consentimento LGPD). |
| `unavailable` | — | Esgotado ou sem oferta. | "Indisponível". Sem ação. |

Regra de cálculo (única, na simulação em `server/mock/availability.ts`; a MIR-89 implementa a real):

1. Estoque (Σ lotes + Σ ajustes) > 0 → `ready` (`lowStock` quando ≤ 2).
2. Senão, oferta de fornecedor ainda válida → `on_order` (a de menor prazo máximo).
3. Senão, a apresentação aceita lista de interesse → `interest_list`.
4. Senão → `unavailable`.

`Product`/`ProductSummary` trazem a disponibilidade **por apresentação**. No card
(`ProductSummary.availability`) vai o **melhor** estado entre as apresentações
(`ready` > `on_order` > `interest_list` > `unavailable`).

## Rotas públicas

### `GET /api/catalog/products`

Perfumes publicados da variante do visitante, em `ProductSummary`.

```json
{
  "items": [
    {
      "id": "prd_khamrah", "slug": "khamrah", "brand": "Lattafa", "name": "Khamrah",
      "image": { "url": "/amostras/frasco.svg", "alt": "Frasco de Khamrah" },
      "fromPriceCents": 3900,
      "availability": { "state": "ready", "dispatchDays": 1, "lowStock": false },
      "presentations": [
        { "id": "pre_khamrah_decant_5", "kind": "decant", "volumeMl": 5, "priceCents": 3900,
          "availability": { "state": "ready", "dispatchDays": 1, "lowStock": false } },
        { "id": "pre_khamrah_bottle_100", "kind": "bottle", "volumeMl": 100, "priceCents": 32900,
          "availability": { "state": "on_order", "leadTimeDays": { "min": 12, "max": 20 }, "confirmedUntil": "2027-03-31T23:59:59.000Z" } }
      ]
    }
  ]
}
```

`image` é `null` quando o perfume não tem imagem autorizada.

### `GET /api/catalog/products/[slug]`

`Product` completo (descrição, notas, perfil sensorial, acordes, ocasiões, imagens, apresentações).

```json
{
  "id": "prd_hawas-ice", "slug": "hawas-ice", "brand": "Rasasi", "name": "Hawas Ice", "version": null,
  "description": "Fresco e aquático…",
  "notes": { "top": ["Menta"], "heart": ["Lavanda"], "base": ["Almíscar"] },
  "profile": { "sweetness": 0.3, "freshness": 0.95, "intensity": 0.55, "longevity": 0.6 },
  "accords": ["fresh", "aquatic", "citrus"], "occasions": ["day", "gym", "summer"],
  "sourceUrl": "https://example.com/hawas-ice",
  "images": [{ "url": "/amostras/frasco.svg", "alt": "Frasco de Hawas Ice" }],
  "presentations": [ { "id": "pre_hawas-ice_decant_5", "kind": "decant", "volumeMl": 5, "priceCents": 4500,
    "availability": { "state": "ready", "dispatchDays": 1, "lowStock": true } } ]
}
```

Resposta `404` com `not_found` se o perfume não existe, não está publicado **ou está fora da
variante do visitante** (igual a inexistente, para não vazar a existência dos extras).

### `POST /api/catalog/presentations/[id]/interest`

Entra na lista de interesse de uma apresentação em `interest_list`. **Sem cobrança.**

```json
// requisição
{ "contact": "ana@exemplo.com", "consent": true }
// 201
{ "id": "int_…", "presentationId": "pre_ameer_decant_5", "contact": "ana@exemplo.com", "consent": true, "createdAt": "…" }
```

`consent` precisa ser `true` (LGPD): senão `400 validation_error`. Apresentação que não está em
`interest_list`: `400 validation_error`. Fora da variante: `404 not_found`.

## Rotas do painel (`/api/admin/*`)

> **Sem autenticação na simulação.** O login e a autorização de todas as rotas `/api/admin` são da
> MIR-85. Até lá, as rotas ficam abertas e só existem na simulação (dados em memória).

| Método e rota | Corpo | Resposta |
|---|---|---|
| `GET /api/admin/products` | — | `{ items: AdminProduct[] }` (todos os status) |
| `POST /api/admin/products` | `ProductInput` | `201 AdminProduct` em `draft` |
| `GET /api/admin/products/[id]` | — | `AdminProduct` |
| `PATCH /api/admin/products/[id]` | `ProductPatch` (campos parciais + `expectedUpdatedAt`) | `AdminProduct`. `stale_write` se `expectedUpdatedAt` não bate. |
| `POST /api/admin/products/[id]/publish` | — | `AdminProduct` em `published`. Exige descrição e ao menos 1 apresentação. |
| `POST /api/admin/products/[id]/deactivate` | — | `AdminProduct` em `inactive` (sai do público). |
| `POST /api/admin/presentations/[id]/lots` | `{ quantity, receivedAt, unitCostCents }` | `201 StockLot` |
| `POST /api/admin/presentations/[id]/adjustments` | `{ delta, reason }` | `201 StockAdjustment`. `insufficient_stock` se o estoque ficaria negativo. |
| `POST /api/admin/presentations/[id]/supplier-offers` | `{ supplier, costCents, priceCents, leadTimeDays, confirmedAt, validUntil }` | `201 SupplierOffer` |
| `GET /api/admin/presentations/[id]/stock-history` | — | `{ items: StockHistoryEntry[] }` (lotes e ajustes, do mais novo ao mais antigo) |
| `GET /api/admin/presentations/[id]/interest` | — | `{ items: InterestSignup[] }` |

`AdminProduct` = `ProductInput` + `id`, `status` (`draft` \| `published` \| `inactive`), `updatedAt` e,
por apresentação, `stockQuantity` e a `availability` calculada.

Exemplo — criar rascunho:

```json
// POST /api/admin/products
{
  "slug": "novo-perfume", "brand": "Marca", "name": "Novo Perfume", "version": null,
  "description": "Texto próprio.",
  "notes": { "top": ["Limão"], "heart": ["Jasmim"], "base": ["Almíscar"] },
  "profile": { "sweetness": 0.5, "freshness": 0.5, "intensity": 0.5, "longevity": 0.5 },
  "accords": ["fresh"], "occasions": ["day"], "sourceUrl": null, "images": [],
  "abParticipation": "both",
  "presentations": [{ "kind": "decant", "volumeMl": 5, "priceCents": 3000, "dispatchDays": 2, "interestLotMinimum": null }]
}
```

Exemplo — receber lote (a apresentação passa a `ready`):

```json
// POST /api/admin/presentations/pre_badee_decant_5/lots
{ "quantity": 5, "receivedAt": "2027-01-09T10:00:00.000Z", "unitCostCents": 1800 }
```

### Teste A/B

`abParticipation` por perfume: `both` (variantes A e B) ou `b_only` (só B), editável no painel.
**Na simulação** a variante vem de `?variant=A|B` (padrão `B`, vê tudo). A MIR-95 atribui a real.
Suposição a confirmar na MIR-95: a variante **A só enxerga pronta entrega**, então apresentações
`on_order`, `interest_list` e `unavailable` somem para ela, mesmo em perfume `both`.

## Erros

| `code` | HTTP | Quando |
|---|---|---|
| `not_found` | 404 | Perfume, apresentação ou slug inexistente; ou fora da variante do visitante. |
| `validation_error` | 400 | Corpo inválido. A `message` começa pelo campo (ex.: `name: Informe o nome.`). |
| `unauthorized` | 401 | Sem sessão de operador (MIR-85; não emitido pela simulação). |
| `forbidden` | 403 | Operador sem permissão (MIR-85; não emitido pela simulação). |
| `slug_taken` | 409 | Já existe perfume com este `slug`. |
| `stale_write` | 409 | `expectedUpdatedAt` não bate: outra pessoa alterou antes. |
| `insufficient_stock` | 409 | O ajuste deixaria o estoque negativo. |

## Composables

- `useProducts()` → `useFetch('/api/catalog/products', { key: 'catalog:products' })`
- `useProduct(slug)` → `useFetch('/api/catalog/products/[slug]', { key: 'catalog:product:<slug>' })`

## Para a MIR-99 e o servidor da conversa

A conversa (`docs/contracts/conversa.md`) usa o `ProductSummary` daqui nas partes
`product-carousel` e `product-comparison` (esta soma `profile`). Os cenários do servidor
simulado da conversa leem os mesmos exemplos.
