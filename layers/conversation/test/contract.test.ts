import { describe, expect, it } from 'vitest'
import { messagePartSchema, messageSchema, sendMessageInputSchema } from '#conversation/schemas/message'
import { streamEventSchema } from '#conversation/schemas/stream'
import { availabilitySchema } from '#catalog/schemas/product'
import { pickScenario, scenarioEvents, scenarioIds, type ScenarioId } from '../server/scenarios'

/** Remonta a mensagem a partir dos eventos, como o cliente faz. */
function assemble(events: ReturnType<typeof scenarioEvents>) {
  const parts: Array<Record<string, unknown>> = []
  let status = 'pending'
  for (const e of events) {
    if (e.type === 'message-start') status = 'streaming'
    if (e.type === 'part-start') parts[e.index] = { ...e.part }
    if (e.type === 'text-delta') (parts[e.index] as { text: string }).text += e.delta
    if (e.type === 'message-complete') status = 'complete'
    if (e.type === 'error') status = 'error'
  }
  return { id: 'm1', role: 'assistant', status, parts, createdAt: new Date().toISOString() }
}

describe('cenários do servidor simulado', () => {
  it.each(scenarioIds)('%s: todo evento passa no schema e a mensagem remontada é válida', (id) => {
    const events = scenarioEvents(id, 'msg_1')
    for (const e of events) expect(streamEventSchema.safeParse(e).success, JSON.stringify(e)).toBe(true)
    expect(events[0]!.type).toBe('message-start')
    expect(messageSchema.safeParse(assemble(events)).success).toBe(true)
  })

  it.each(scenarioIds.filter(id => id !== 'error_midway'))('%s: termina em message-complete e oferece um próximo passo', (id) => {
    const events = scenarioEvents(id, 'msg_1')
    expect(events.at(-1)!.type).toBe('message-complete')
    const parts = assemble(events).parts.map(p => p.type)
    expect(parts.some(t => t === 'suggestions' || t === 'mood-picker' || t === 'product-carousel')).toBe(true)
  })

  it('erro no meio: texto parcial antes do evento error, sem message-complete', () => {
    const events = scenarioEvents('error_midway', 'msg_1')
    const errorAt = events.findIndex(e => e.type === 'error')
    const firstDelta = events.findIndex(e => e.type === 'text-delta')
    expect(firstDelta).toBeGreaterThan(-1)
    expect(firstDelta).toBeLessThan(errorAt)
    expect(events.at(-1)).toMatchObject({ type: 'error', code: 'provider_timeout', retryable: true })
    expect(events.some(e => e.type === 'message-complete')).toBe(false)
  })

  it('recomendação traz carrossel com 3 perfumes; comparação traz 2', () => {
    const rec = assemble(scenarioEvents('recommendation', 'm')).parts
    expect(rec.find(p => p.type === 'product-carousel')).toMatchObject({ products: { length: 3 } })
    const cmp = assemble(scenarioEvents('comparison', 'm')).parts
    expect(cmp.find(p => p.type === 'product-comparison')).toMatchObject({ products: { length: 2 } })
  })

  it('primeira visita traz mood-picker com Frescor, Intensidade e Personalidade', () => {
    const picker = assemble(scenarioEvents('first_visit', 'm')).parts.find(p => p.type === 'mood-picker') as { options: Array<{ label: string }> }
    expect(picker.options.map(o => o.label)).toEqual(['Frescor', 'Intensidade', 'Personalidade'])
  })

  it.each<[string, ScenarioId]>([
    ['oi, tudo bem?', 'first_visit'],
    ['quero comparar os dois', 'comparison'],
    ['algo até R$ 50', 'budget'],
    ['preciso pra amanhã', 'fast_delivery'],
    ['não gostei desses', 'refuse_first'],
    ['o Bade\'e esgotou?', 'sold_out'],
    ['tem perfume vegano?', 'no_match'],
    ['algo fresco para a academia', 'recommendation'],
  ])('palavra-chave "%s" escolhe %s', (text, id) => {
    expect(pickScenario(text)).toBe(id)
  })
})

describe('schemas do contrato', () => {
  it('parte com type desconhecido falha', () => {
    expect(messagePartSchema.safeParse({ type: 'video', url: 'x' }).success).toBe(false)
  })

  it('evento com type desconhecido falha', () => {
    expect(streamEventSchema.safeParse({ type: 'part-update', index: 0 }).success).toBe(false)
  })

  it('availability com state desconhecido ou campo de outro estado falha', () => {
    expect(availabilitySchema.safeParse({ state: 'soon' }).success).toBe(false)
    expect(availabilitySchema.safeParse({ state: 'unavailable', dispatchDays: 1 }).success).toBe(false)
    expect(availabilitySchema.safeParse({ state: 'ready', dispatchDays: 1, lowStock: false }).success).toBe(true)
  })

  it('entrada: 1 a 1000 caracteres, sem só espaços', () => {
    expect(sendMessageInputSchema.safeParse({ text: '   ' }).success).toBe(false)
    expect(sendMessageInputSchema.safeParse({ text: 'a'.repeat(1001) }).success).toBe(false)
    expect(sendMessageInputSchema.safeParse({ text: '  oi  ' }).data?.text).toBe('oi')
  })
})
