// Cenários fixos do servidor simulado da conversa (SIMULAÇÃO, MIR-63).
// A MIR-99 troca esta fonte pelo Qwen na mesma rota, sem mudar os eventos.
import type { MessagePart, Suggestion } from '#conversation/types/message'
import type { StreamEvent } from '#conversation/types/stream'
import { products, withProfile } from './products'

export const scenarioIds = [
  'recommendation',
  'comparison',
  'no_results',
  'error_midway',
  'first_visit',
  'budget',
  'refuse_first',
  'fast_delivery',
  'sold_out',
  'no_match',
  'continuation',
] as const

export type ScenarioId = (typeof scenarioIds)[number]

type Step
  = | { kind: 'text', text: string }
    | { kind: 'part', part: Exclude<MessagePart, { type: 'text' }> }
    | { kind: 'error', code: Extract<StreamEvent, { type: 'error' }>['code'], message: string, retryable: boolean }

const text = (t: string): Step => ({ kind: 'text', text: t })
const part = (p: Exclude<MessagePart, { type: 'text' }>): Step => ({ kind: 'part', part: p })
const chips = (...labels: Array<string | Suggestion>): Step =>
  part({
    type: 'suggestions',
    items: labels.map((l, i) => (typeof l === 'string' ? { id: `s${i + 1}`, label: l, kind: 'reply' } : l)),
  })

const compareChip: Suggestion = { id: 'compare', label: 'Comparar fragrâncias', kind: 'action' }

const scenarios: Record<ScenarioId, Step[]> = {
  recommendation: [
    text('Separei três que combinam com o que você contou. Todos têm decant de 5 ml para testar em casa antes do frasco.'),
    part({ type: 'product-carousel', products: [products.khamrah, products.hawas, products.ameer] }),
    chips('Quero algo mais fresco', 'Qual dura mais na pele?', compareChip),
  ],
  comparison: [
    text('O Khamrah é quente e doce, ótimo para a noite. O Hawas Ice é refrescante e vai bem no calor.'),
    part({ type: 'product-comparison', products: [withProfile(products.khamrah), withProfile(products.hawas)] }),
    chips('Quero o Khamrah no kit', 'Quero o Hawas Ice no kit', 'Ver outras opções'),
  ],
  no_results: [
    text('Não encontrei nada que seja ao mesmo tempo bem doce, bem fresco e com fixação baixa. Posso relaxar um dos critérios?'),
    chips('Ver opções mais doces', 'Ver opções mais frescas', 'Pode ter fixação alta'),
  ],
  error_midway: [
    text('Boa escolha de ocasião. Para um jantar, eu iria em algo quente e envolvente, como'),
    { kind: 'error', code: 'provider_timeout', message: 'A resposta demorou demais e foi interrompida.', retryable: true },
  ],
  first_visit: [
    text('Oi! Me conta como você quer se sentir usando o perfume. Pode escolher um caminho abaixo ou escrever do seu jeito.'),
    part({
      type: 'mood-picker',
      options: [
        { id: 'freshness', label: 'Frescor', description: 'Leve, limpo, para o dia a dia', prompt: 'Quero algo fresco e leve para o dia a dia' },
        { id: 'intensity', label: 'Intensidade', description: 'Marcante, que as pessoas notam', prompt: 'Quero um perfume intenso e marcante' },
        { id: 'personality', label: 'Personalidade', description: 'Diferente, com assinatura própria', prompt: 'Quero um perfume com personalidade, fora do comum' },
      ],
    }),
  ],
  budget: [
    text('Dentro do seu orçamento, estes dois entregam bastante. O Asad sai por menos e tem frasco à pronta entrega.'),
    part({ type: 'product-carousel', products: [products.asad, products.khamrah] }),
    chips('Só decants, por enquanto', 'Qual rende mais?', compareChip),
  ],
  refuse_first: [
    text('Tranquilo, vamos por outro caminho. Se o doce não agradou, estes são mais secos e amadeirados.'),
    part({ type: 'product-carousel', products: [products.amber, products.ameer] }),
    chips('Ainda não é isso', 'Gostei do primeiro', compareChip),
  ],
  fast_delivery: [
    text('Estes saem em até 2 dias úteis. Os que dependem de encomenda ficaram de fora.'),
    part({ type: 'product-carousel', products: [products.asad, products.hawas] }),
    chips('Quero o Asad no kit', 'Tem algo mais doce?'),
  ],
  sold_out: [
    text('O Bade\'e Al Oud está esgotado no momento. Estes dois têm uma pegada parecida e estão disponíveis.'),
    part({ type: 'product-carousel', products: [products.khamrah, products.amber] }),
    chips('Me avise quando voltar', 'Qual é o mais parecido?'),
  ],
  // Segue a frase cortada de `error_midway`: o primeiro trecho de texto emenda no anterior.
  continuation: [
    text(' o Khamrah: tâmara, canela e baunilha, um perfume que envolve e dura a noite toda.'),
    chips('Quero o Khamrah no kit', 'Ver outras opções'),
  ],
  no_match: [
    text('Ainda não temos no catálogo nada com esse perfil. Prefiro não indicar algo que não combina com você.'),
    chips('Me mostra o mais próximo', 'Começar de novo'),
  ],
}

const keywordRules: Array<[RegExp, ScenarioId]> = [
  [/^continue de onde parou/i, 'continuation'],
  [/\b(oi|olá|ola|começar|não sei|nao sei)\b/i, 'first_visit'],
  [/compar/i, 'comparison'],
  [/esgotad|bade.?e/i, 'sold_out'],
  [/não gostei|nao gostei|outra opção|outra opcao|não curti|nao curti/i, 'refuse_first'],
  [/barat|orçamento|orcamento|até r\$|ate r\$/i, 'budget'],
  [/rápid|rapid|urgente|amanhã|amanha|essa semana/i, 'fast_delivery'],
  [/doce.*fresc.*fixação baixa|impossível|impossivel/i, 'no_results'],
  [/vegano|sem álcool|sem alcool|unissex infantil/i, 'no_match'],
]

export function isScenarioId(value: unknown): value is ScenarioId {
  return typeof value === 'string' && (scenarioIds as readonly string[]).includes(value)
}

/** Escolhe o cenário pela mensagem. Sem palavra-chave: recomendação. */
export function pickScenario(message: string): ScenarioId {
  return keywordRules.find(([re]) => re.test(message))?.[1] ?? 'recommendation'
}

/** Quebra o texto em pedaços de até 2 palavras, como um modelo faria. */
function chunk(t: string): string[] {
  return t.match(/\S+\s*\S*\s*/g) ?? [t]
}

/** Sequência completa de eventos de um cenário. */
export function scenarioEvents(id: ScenarioId, messageId: string, now = new Date()): StreamEvent[] {
  const events: StreamEvent[] = [{ type: 'message-start', messageId, createdAt: now.toISOString() }]
  let index = 0
  const steps = scenarios[id]
  for (const [i, step] of steps.entries()) {
    if (step.kind === 'error') {
      events.push({ type: 'error', code: step.code, message: step.message, retryable: step.retryable })
      return events
    }
    if (step.kind === 'text') {
      events.push({ type: 'part-start', index, part: { type: 'text', text: '' } })
      for (const delta of chunk(step.text)) events.push({ type: 'text-delta', index, delta })
    }
    else {
      events.push({ type: 'part-start', index, part: step.part })
    }
    // Um corte no meio deixa a parte aberta: o erro chega sem `part-complete`.
    if (steps[i + 1]?.kind !== 'error') events.push({ type: 'part-complete', index })
    index++
  }
  events.push({ type: 'message-complete', messageId })
  return events
}
