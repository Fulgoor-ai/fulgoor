import { describe, expect, it } from 'vitest'
import { streamEventSchema } from '#conversation/schemas/stream'
import { scenarioIds } from '../server/scenarios'
import { createMockServer, readSse } from './support/mockServer'

const post = (fetch: ReturnType<typeof createMockServer>['fetch'], body: unknown, query = '') =>
  fetch(`/api/conversation/c1/messages${query}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

describe('POST /api/conversation/[id]/messages', () => {
  it('responde em SSE', async () => {
    const { fetch } = createMockServer()
    const res = await post(fetch, { text: 'algo fresco' })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/event-stream')
  })

  it.each(scenarioIds)('?scenario=%s: todos os eventos passam no schema', async (id) => {
    const { fetch } = createMockServer()
    const events = await readSse(await post(fetch, { text: 'qualquer coisa' }, `?scenario=${id}`))
    expect(events.length).toBeGreaterThan(2)
    for (const e of events) expect(streamEventSchema.safeParse(e).success, JSON.stringify(e)).toBe(true)
  })

  it('escolhe o cenário pela palavra-chave', async () => {
    const { fetch } = createMockServer()
    const events = await readSse(await post(fetch, { text: 'quero comparar' }))
    expect(events.some(e => (e as { part?: { type: string } }).part?.type === 'product-comparison')).toBe(true)
  })

  it.each([
    ['vazio', {}, 'Escreva uma mensagem.'],
    ['só espaços', { text: '   ' }, 'Escreva uma mensagem.'],
    ['longo demais', { text: 'a'.repeat(1001) }, 'A mensagem pode ter até 1000 caracteres.'],
    ['tipo errado', { text: 42 }, 'Escreva uma mensagem.'],
  ])('entrada inválida (%s) responde 400 em português', async (_, body, message) => {
    const { fetch } = createMockServer()
    const res = await post(fetch, body)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ code: 'validation_error', message })
  })

  it('JSON quebrado responde 400', async () => {
    const { fetch } = createMockServer()
    const res = await post(fetch, '{"text":')
    expect(res.status).toBe(400)
    expect(await res.json()).toMatchObject({ code: 'validation_error' })
  })
})
