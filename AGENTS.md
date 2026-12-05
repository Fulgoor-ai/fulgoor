# Fulgoor — AGENTS.md

Descoberta de perfumes árabes por conversa. O usuário descreve como quer se
sentir, a IA recomenda fragrâncias, o usuário monta um kit de decants, testa
em casa e converte o valor do kit em crédito para o frasco.

**A UI é conversacional.** A conversa é o produto, não um widget. Qualquer
decisão de UI deve ser avaliada primeiro pela experiência dentro do chat.

## Stack

- Nuxt 4 (diretório `app/`, Vue 3 `<script setup lang="ts">`, TypeScript estrito)
- Nuxt Layers para separar contextos de domínio (`layers/*`)
- Pinia (`@pinia/nuxt`) para estado de contexto; `useState` só para estado de UI trivial
- CSS: custom properties (`layers/base/app/assets/css/tokens.css`) + `<style scoped>`.
  Sem framework utilitário por enquanto — decisão revisável, ver skill `design-system`.
  Stylelint bloqueia valor cru (cor, espaço, raio, fonte, z-index, duração) fora do `tokens.css`.
- Fonte: Plus Jakarta Sans (via `@nuxt/fonts`)
- Ícones: `@nuxt/icon` com **um** set só — Lucide (`<Icon name="lucide:arrow-right" />`)
- Imagens: `@nuxt/image` (`<NuxtImg>`)
- Validação (server e contratos): zod
- Testes: vitest + `@nuxt/test-utils`. `*.test.ts` = unitário puro (node);
  `*.nuxt.test.ts` = componente/composable com runtime Nuxt (`mountSuspended`)
- TypeScript fixado em `~6.0`: TS 7 ainda quebra vue-tsc e typescript-eslint.
  Só subir quando `pnpm peers check` ficar limpo.
- pnpm via corepack (`corepack pnpm ...`; versão em `packageManager`). Scripts de
  build de dependências precisam de aprovação explícita (`pnpm-workspace.yaml` → `allowBuilds`).
- Mobile-first. Referência de layout: 393px (iPhone 16).

## Estrutura (resumo — detalhes na skill `nuxt-architecture`)

```
app/                  shell: páginas, layouts, composição entre contextos
layers/
  base/               design system: tokens, primitivos Ui*, utilitários sem domínio
  catalog/            fragrâncias: card, detalhe, notas, acordes, ocasião
  kit/                kit de decants, carrinho, crédito
  conversation/       thread, mensagens, composer, sugestões, streaming
```

Direção de dependência: `app → conversation → kit → catalog → base`.
Nunca o contrário.

## Skills do projeto (`.claude/skills/`)

| Skill | Quando carregar |
|---|---|
| `design-system` | Qualquer CSS, cor, espaçamento, tipografia, novo token, novo primitivo `Ui*` |
| `nuxt-architecture` | Criar arquivo, decidir onde algo mora, criar contexto/layer, server routes |
| `component-patterns` | Criar/alterar componente, API de props/slots/emits, promover para `base` |
| `conversational-ux` | Qualquer coisa no chat: mensagens, partes ricas, streaming, composer, chips |

Ao criar UI no chat, normalmente as quatro se aplicam. Carregue antes de escrever.

## Gate

```
pnpm gate        # tudo abaixo, em ordem
pnpm lint        # eslint (@nuxt/eslint) + stylelint (tokens) + scripts/check-boundaries.mjs
pnpm typecheck   # nuxt typecheck (vue-tsc)
pnpm test        # vitest: projetos "unit" e "nuxt"
```

`pnpm lint:fix` corrige o que for automático. Antes do primeiro comando numa
máquina nova: `corepack pnpm install` (roda `nuxt prepare`, que gera `.nuxt/`
— eslint e typecheck dependem dele).

Nada é commitado com gate vermelho.

## Pull requests e merge (Claude e Codex)

Regra do projeto, válida para os dois agentes. O Claude implementa o frontend e o
Codex o backend. O outro agente sempre faz a revisão técnica, e o autor corrige os
achados.

- Abra PR só com `pnpm gate` verde.
- **PR comum:** abra o PR e rode `gh pr merge <NÚMERO_DO_PR> --auto --squash` com a
  conta do GitHub autorizada para o agente. O merge acontece quando as checagens
  obrigatórias da `main` passam.
- **PR sensível:** mudança em pagamento (Mercado Pago, pedido, reserva, webhook,
  crédito), estoque (lotes, ajustes, encomendas, disponibilidade) ou acesso ao
  `/admin` (login, sessão, autorização). Abra como draft (`gh pr create --draft`).
  Só depois que o outro agente revisar sem achado bloqueante, rode
  `gh pr ready <N>` e `gh pr merge <N> --auto --squash`.
- Na dúvida, trate o PR como sensível. Issue com label `security-sensitive` é sempre sensível.
- Nunca use `--admin`, nunca pule checagem e nunca faça merge sem `--auto`.
- **Pré-requisito:** o `--auto` só protege se a `main` exigir o gate no CI
  (MIR-100). Até lá, a `main` não tem proteção e o comando faria merge sem checagem.
  Abra o PR, não habilite o auto-merge e avise no PR.

## Deploy de QA (Cloudflare Workers)

- URL: https://fulgoor-qa.miraisoft-co.workers.dev (worker `fulgoor-qa`, config em `wrangler.jsonc`)
- `pnpm deploy:qa` → build com `NITRO_PRESET=cloudflare_module` + `wrangler deploy`.
  `pnpm build` continua gerando o servidor Node; o preset de Workers só entra nos scripts `:cf`/`:qa`.
- `pnpm preview:cf` roda o mesmo bundle localmente no workerd. Teste ali antes de publicar.
- **Imagens:** o provider padrão do `@nuxt/image` (ipx/sharp) **não roda em Workers**.
  Hoje `image.provider` é `none` (`nuxt.config.ts`): a imagem é servida como está, sem
  redimensionar nem converter formato. Por isso, suba fotos já otimizadas (WebP, ~800px).
  Para trocar, ative Image Transformations na zona da Cloudflare, mude para
  `provider: 'cloudflare'` (com `cloudflare.baseURL`) e valide no `preview:cf`.
  Use sempre `<UiImage>`, nunca `<NuxtImg>` direto.
- Segredos do worker: `wrangler secret put NOME` — nunca em `wrangler.jsonc`.

## Condição de parada

Se o gate continuar vermelho após 3 tentativas de correção, pare e reporte o
que foi tentado, o erro exato e a hipótese atual.

## Lições

Bugs de produção resolvidos ficam em `LICOES.md`. Leia antes de mexer.
