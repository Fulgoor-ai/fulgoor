import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { effectScope } from 'vue'
import { useConversationStore } from '../app/stores/conversation'
import { useConversation } from '../app/composables/useConversation'
import { CONVERSATION_STORAGE_KEY } from '../app/utils/conversationStorage'
import { createMockServer } from './support/mockServer'

const until = async (check: () => boolean, timeoutMs = 2000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 2))
  }
}

const sseResponse = (lines: string[]) =>
  new Response(lines.map(l => `data: ${l}\n\n`).join(''), { headers: { 'content-type': 'text/event-stream' } })

let server: ReturnType<typeof createMockServer>

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
  server = createMockServer()
  vi.stubGlobal('fetch', server.fetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('useConversationStore', () => {
  it('envio otimista: a mensagem da pessoa e a bolha pendente entram na hora', async () => {
    const store = useConversationStore()
    const id = store.create()
    const done = store.send(id, '  algo fresco para a academia  ')

    const [user, assistant] = store.get(id)!.messages
    expect(user).toMatchObject({ role: 'user', status: 'complete', parts: [{ type: 'text', text: 'algo fresco para a academia' }] })
    expect(assistant).toMatchObject({ role: 'assistant', status: 'pending', parts: [] })
    expect(store.get(id)!.title).toBe('algo fresco para a academia')
    await done
  })

  it('resposta completa: monta texto, carrossel e sugestões', async () => {
    const store = useConversationStore()
    const id = store.create()
    expect(await store.send(id, 'qualquer', { scenario: 'recommendation' })).toEqual({ ok: true })

    const assistant = store.get(id)!.messages[1]!
    expect(assistant.status).toBe('complete')
    expect(assistant.parts.map(p => p.type)).toEqual(['text', 'product-carousel', 'suggestions'])
    const text = assistant.parts[0]!
    expect(text.type === 'text' && text.text).toMatch(/^Separei três que combinam.*antes do frasco\.$/)
  })

  it('stop no meio: mantém o que chegou e marca como parada', async () => {
    server = createMockServer({ delayMs: 5 })
    vi.stubGlobal('fetch', server.fetch)
    const store = useConversationStore()
    const id = store.create()
    const done = store.send(id, 'x', { scenario: 'recommendation' })

    await until(() => store.get(id)!.messages[1]!.parts.length > 0)
    store.stop(id)
    await done

    const assistant = store.get(id)!.messages[1]!
    expect(assistant.status).toBe('complete')
    expect(assistant.stopped).toBe(true)
    expect(assistant.parts.some(p => p.type === 'suggestions')).toBe(false)
    expect(server.requests[0]!.signal.aborted).toBe(true)
  })

  it('stop antes de chegar qualquer parte: a bolha vazia sai', async () => {
    server = createMockServer({ delayMs: 50 })
    vi.stubGlobal('fetch', server.fetch)
    const store = useConversationStore()
    const id = store.create()
    const done = store.send(id, 'x')
    store.stop(id)
    await done
    expect(store.get(id)!.messages.map(m => m.role)).toEqual(['user'])
    expect(store.isBusy(id)).toBe(false)
  })

  it('erro no meio do stream: texto parcial preservado e erro tipado', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x', { scenario: 'error_midway' })

    const assistant = store.get(id)!.messages[1]!
    expect(assistant.status).toBe('error')
    expect(assistant.error).toEqual({ code: 'provider_timeout', message: expect.any(String), retryable: true })
    const text = assistant.parts[0]!
    expect(text.type === 'text' && text.text.length).toBeGreaterThan(10)
  })

  it('envio duplo é bloqueado enquanto há resposta aberta', async () => {
    const store = useConversationStore()
    const id = store.create()
    const first = store.send(id, 'primeira')
    expect(await store.send(id, 'segunda')).toEqual({ ok: false, reason: 'busy' })
    await first
    expect(store.get(id)!.messages.filter(m => m.role === 'user')).toHaveLength(1)
  })

  it('texto vazio, só espaços ou longo demais não envia', async () => {
    const store = useConversationStore()
    const id = store.create()
    expect(await store.send(id, '   ')).toEqual({ ok: false, reason: 'empty' })
    expect(await store.send(id, 'a'.repeat(1001))).toEqual({ ok: false, reason: 'too_long' })
    expect(store.get(id)!.messages).toHaveLength(0)
    expect(server.requests).toHaveLength(0)
  })

  it('retry após erro no stream: troca a resposta com erro por uma nova', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x', { scenario: 'error_midway' })
    const failed = store.get(id)!.messages[1]!

    expect(await store.retry(id, failed.id, { scenario: 'recommendation' })).toEqual({ ok: true })
    const messages = store.get(id)!.messages
    expect(messages.map(m => [m.role, m.status])).toEqual([['user', 'complete'], ['assistant', 'complete']])
    expect(messages[1]!.id).not.toBe(failed.id)
  })

  it('resume: segue do ponto em que parou, emenda o texto e mantém o que já chegou', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'perfume para um jantar', { scenario: 'error_midway' })
    const failed = store.get(id)!.messages[1]!
    const partial = (failed.parts[0] as { text: string }).text

    expect(await store.resume(id, failed.id)).toEqual({ ok: true })
    const messages = store.get(id)!.messages
    expect(messages).toHaveLength(2) // sem nova bolha e sem nova mensagem da pessoa
    const msg = messages[1]!
    expect(msg.id).toBe(failed.id)
    expect(msg.status).toBe('complete')
    expect(msg.error).toBeUndefined()
    const first = msg.parts[0] as { type: string, text: string }
    expect(first.text.startsWith(partial)).toBe(true)
    expect(first.text.length).toBeGreaterThan(partial.length)
    expect(msg.parts.map(p => p.type)).toEqual(['text', 'suggestions'])
  })

  it('resume só vale para resposta da IA com erro e parte recebida', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x', { scenario: 'recommendation' })
    const ok = store.get(id)!.messages[1]!
    expect(await store.resume(id, ok.id)).toEqual({ ok: false, reason: 'not_found' })
  })

  it('falha de rede no envio: a mensagem da pessoa fica com erro e o texto, preservado', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockImplementation(server.fetch))
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'perfume para o inverno')

    const messages = store.get(id)!.messages
    expect(messages).toHaveLength(1)
    expect(messages[0]).toMatchObject({ role: 'user', status: 'error', error: { code: 'network', retryable: true } })
    expect(messages[0]!.parts).toEqual([{ type: 'text', text: 'perfume para o inverno' }])

    await store.retry(id, messages[0]!.id)
    expect(store.get(id)!.messages.map(m => [m.role, m.status])).toEqual([['user', 'complete'], ['assistant', 'complete']])
  })

  it('400 do servidor vira erro na mensagem da pessoa com a mensagem do servidor', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ code: 'validation_error', message: 'Escreva uma mensagem.' }, { status: 400 }))
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x')
    expect(store.get(id)!.messages[0]).toMatchObject({ status: 'error', error: { code: 'internal', message: 'Escreva uma mensagem.', retryable: false } })
  })

  it('stream que fecha sem message-complete termina em erro, sem ficar preso', async () => {
    vi.stubGlobal('fetch', async () => sseResponse([
      JSON.stringify({ type: 'message-start', messageId: 'm', createdAt: new Date().toISOString() }),
      JSON.stringify({ type: 'part-start', index: 0, part: { type: 'text', text: '' } }),
      JSON.stringify({ type: 'text-delta', index: 0, delta: 'Oi' }),
    ]))
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x')
    const assistant = store.get(id)!.messages[1]!
    expect(assistant).toMatchObject({ status: 'error', error: { code: 'network' }, parts: [{ type: 'text', text: 'Oi' }] })
    expect(store.isBusy(id)).toBe(false)
  })

  it('evento fora do contrato é descartado com aviso, sem quebrar a conversa', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('fetch', async () => sseResponse([
      JSON.stringify({ type: 'message-start', messageId: 'm', createdAt: new Date().toISOString() }),
      JSON.stringify({ type: 'part-start', index: 0, part: { type: 'video', url: 'x' } }),
      'isto não é json',
      JSON.stringify({ type: 'part-start', index: 0, part: { type: 'text', text: 'Tudo certo.' } }),
      JSON.stringify({ type: 'part-complete', index: 0 }),
      JSON.stringify({ type: 'message-complete', messageId: 'm' }),
    ]))
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x')

    expect(warn).toHaveBeenCalledTimes(2)
    expect(store.get(id)!.messages[1]).toMatchObject({ status: 'complete', parts: [{ type: 'text', text: 'Tudo certo.' }] })
  })

  it('manda o histórico de texto dos turnos anteriores', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'primeira', { scenario: 'recommendation' })
    await store.send(id, 'segunda', { scenario: 'recommendation' })

    const body = await server.requests[1]!.json()
    expect(body.text).toBe('segunda')
    expect(body.history.map((h: { role: string }) => h.role)).toEqual(['user', 'assistant'])
    expect(body.history[0].text).toBe('primeira')
  })
})

describe('useConversation', () => {
  it('sair da tela durante o streaming aborta a requisição', async () => {
    server = createMockServer({ delayMs: 20 })
    vi.stubGlobal('fetch', server.fetch)
    const store = useConversationStore()
    const id = store.create()

    const scope = effectScope()
    const conversation = scope.run(() => useConversation(id))!
    const done = conversation.send('x')
    await until(() => server.requests.length > 0)
    expect(conversation.isBusy.value).toBe(true)

    scope.stop()
    await done
    expect(server.requests[0]!.signal.aborted).toBe(true)
    expect(store.isBusy(id)).toBe(false)
  })
})

describe('persistência no aparelho', () => {
  it('recarregar restaura as conversas', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'algo fresco', { scenario: 'recommendation' })

    setActivePinia(createPinia())
    const reloaded = useConversationStore()
    expect(reloaded.get(id)).toBeUndefined()
    reloaded.hydrate()
    expect(reloaded.get(id)!.messages.map(m => m.status)).toEqual(['complete', 'complete'])
    expect(reloaded.list[0]!.title).toBe('algo fresco')
  })

  it('resposta que estava chegando ao fechar a página volta como erro', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x', { scenario: 'recommendation' })
    const raw = JSON.parse(localStorage.getItem(CONVERSATION_STORAGE_KEY)!)
    raw.conversations[0].messages[1].status = 'streaming'
    localStorage.setItem(CONVERSATION_STORAGE_KEY, JSON.stringify(raw))

    setActivePinia(createPinia())
    const reloaded = useConversationStore()
    reloaded.hydrate()
    expect(reloaded.get(id)!.messages[1]).toMatchObject({ status: 'error', error: { code: 'network' } })
    expect(reloaded.isBusy(id)).toBe(false)
  })

  it.each([
    ['JSON corrompido', '{não é json'],
    ['versão antiga', JSON.stringify({ version: 0, conversations: [] })],
    ['formato errado', JSON.stringify({ version: 1, conversations: 'x' })],
  ])('%s é descartado sem quebrar', (_, raw) => {
    localStorage.setItem(CONVERSATION_STORAGE_KEY, raw)
    const store = useConversationStore()
    expect(() => store.hydrate()).not.toThrow()
    expect(store.list).toEqual([])
    expect(localStorage.getItem(CONVERSATION_STORAGE_KEY)).toBeNull()
  })

  it('conversa inválida é descartada e as válidas ficam', async () => {
    const store = useConversationStore()
    const id = store.create()
    await store.send(id, 'x', { scenario: 'recommendation' })
    const raw = JSON.parse(localStorage.getItem(CONVERSATION_STORAGE_KEY)!)
    raw.conversations.push({ id: 'quebrada', messages: 'x' })
    localStorage.setItem(CONVERSATION_STORAGE_KEY, JSON.stringify(raw))

    setActivePinia(createPinia())
    const reloaded = useConversationStore()
    reloaded.hydrate()
    expect(reloaded.list.map(c => c.id)).toEqual([id])
  })
})
