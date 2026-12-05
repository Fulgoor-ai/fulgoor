import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Page from './[id].vue'
import { useConversationStore } from '../../../layers/conversation/app/stores/conversation'
import { createMockServer } from '../../../layers/conversation/test/support/mockServer'

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 5))
  }
}

beforeEach(() => {
  localStorage.clear()
  useConversationStore().conversations = {}
  vi.stubGlobal('fetch', createMockServer({ delayMs: 30 }).fetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('/conversa/[id]', () => {
  it('enviar: bolha na hora, indicador de digitação e depois o texto da resposta', async () => {
    const store = useConversationStore()
    const id = store.create()
    const w = await mountSuspended(Page, { route: `/conversa/${id}`, attachTo: document.body })

    const textarea = w.get('textarea')
    await textarea.setValue('quero algo fresco para a academia')
    await w.get('form').trigger('submit')

    // Na hora: bolha da pessoa, campo limpo, foco no composer
    expect(w.text()).toContain('quero algo fresco para a academia')
    expect((textarea.element as HTMLTextAreaElement).value).toBe('')
    expect(document.activeElement).toBe(textarea.element)

    // Digitando
    expect(w.find('[role="status"]').exists()).toBe(true)
    expect(w.get('[role="log"]').attributes('aria-busy')).toBe('true')

    // Resposta
    await until(() => store.get(id)!.messages.at(-1)?.status === 'complete')
    await flushPromises()
    const reply = store.get(id)!.messages.at(-1)!
    const first = reply.parts.find(p => p.type === 'text')
    expect(first && first.type === 'text' && first.text.length).toBeGreaterThan(0)
    expect(w.text()).toContain((first as { text: string }).text.slice(0, 20))
    expect(w.find('[role="status"]').exists()).toBe(false)
    expect(w.get('[role="log"]').attributes('aria-busy')).toBeUndefined()
    w.unmount()
  })

  it('conversa inexistente neste aparelho: não renderiza a thread', async () => {
    const w = await mountSuspended(Page, { route: '/conversa/conv_nao_existe' })
    expect(w.find('[role="log"]').exists()).toBe(false)
    w.unmount()
  })
})

describe('/conversa/[id] — recomendação', () => {
  it('3 cards na thread e as sugestões acima do composer; tocar numa sugestão envia e as antigas somem', async () => {
    const store = useConversationStore()
    const id = store.create()
    const w = await mountSuspended(Page, { route: `/conversa/${id}`, attachTo: document.body })

    await w.get('textarea').setValue('algo para o trabalho')
    await w.get('form').trigger('submit')
    await until(() => store.get(id)!.messages.at(-1)?.status === 'complete')
    await flushPromises()
    await flushPromises()

    const log = w.get('[role="log"]')
    expect(log.findAll('article article')).toHaveLength(3) // mensagem > card
    const chips = w.get('[aria-label="Sugestões de resposta"]')
    expect(log.element.contains(chips.element)).toBe(false) // fora da thread
    const composer = w.get('form')
    expect(chips.element.compareDocumentPosition(composer.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy() // acima do composer

    const first = chips.findAll('button')[0]!.text()
    await chips.findAll('button')[0]!.trigger('click')
    await flushPromises()
    expect(w.find('[aria-label="Sugestões de resposta"]').exists()).toBe(false)
    expect(w.text()).toContain(first)
    w.unmount()
  })

  it('sem conexão: aviso fixo, envio desabilitado e texto preservado; ao voltar, o aviso some', async () => {
    const store = useConversationStore()
    const id = store.create()
    const w = await mountSuspended(Page, { route: `/conversa/${id}`, attachTo: document.body })
    expect(w.text()).not.toContain('Sem conexão')

    window.dispatchEvent(new Event('offline'))
    await flushPromises()
    expect(w.text()).toContain('Sem conexão')
    await w.get('textarea').setValue('algo doce')
    expect(w.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await w.get('form').trigger('submit')
    expect(store.get(id)!.messages).toHaveLength(0)
    expect((w.get('textarea').element as HTMLTextAreaElement).value).toBe('algo doce')

    window.dispatchEvent(new Event('online'))
    await flushPromises()
    expect(w.text()).not.toContain('Sem conexão')
    expect(w.get('button[type="submit"]').attributes('disabled')).toBeUndefined()
  })
})
