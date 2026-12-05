import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Page from './conversas.vue'
import Conversa from './conversa/[id].vue'
import { useConversationStore } from '../../layers/conversation/app/stores/conversation'
import { relativeTime } from '../../layers/conversation/app/utils/relativeTime'
import { loadScroll, saveScroll } from '../../layers/conversation/app/utils/scrollMemory'
import type { Conversation } from '../../layers/conversation/app/utils/conversationStorage'

const iso = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toISOString()
const conv = (id: string, text: string, daysAgo: number): Conversation => ({
  id, title: text, createdAt: iso(daysAgo), updatedAt: iso(daysAgo),
  messages: [{ id: `${id}_u`, role: 'user', status: 'complete', createdAt: iso(daysAgo), parts: [{ type: 'text', text }] }],
})

function seed(list: Conversation[]) {
  const store = useConversationStore()
  store.conversations = Object.fromEntries(list.map(c => [c.id, c]))
  store.hydrated = true
  return store
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
})
afterEach(() => {
  document.body.innerHTML = ''
})

describe('relativeTime', () => {
  const now = new Date('2026-12-05T12:00:00Z')
  it('formata em português', () => {
    expect(relativeTime('2026-12-03T12:00:00Z', now)).toBe('há 2 dias')
    expect(relativeTime('2026-12-05T09:00:00Z', now)).toBe('há 3 horas')
    expect(relativeTime('2026-12-05T11:59:40Z', now)).toBe('agora')
  })
})

describe('/conversas', () => {
  it('lista vazia: mensagem e "Começar uma conversa"', async () => {
    seed([])
    const w = await mountSuspended(Page, { route: '/conversas' })
    expect(w.text()).toContain('Você ainda não tem conversas')
    expect(w.get('a').text()).toBe('Começar uma conversa')
    w.unmount()
  })

  it('da mais recente para a mais antiga, com título e data relativa', async () => {
    seed([conv('a', 'algo fresco', 5), conv('b', 'doce para a noite', 1), conv('c', 'marcante', 3)])
    const w = await mountSuspended(Page, { route: '/conversas' })
    expect(w.findAll('.list__title').map(t => t.text())).toEqual(['doce para a noite', 'marcante', 'algo fresco'])
    expect(w.findAll('.list__date').map(t => t.text())).toEqual(['há 1 dia', 'há 3 dias', 'há 5 dias'])
    w.unmount()
  })

  it('abrir leva a /conversa/[id]', async () => {
    seed([conv('a', 'algo fresco', 1)])
    const w = await mountSuspended(Page, { route: '/conversas' })
    expect(w.get('a.list__link').attributes('href')).toBe('/conversa/a')
    w.unmount()
  })

  it('apagar pede confirmação, cancelar mantém, confirmar apaga e anuncia', async () => {
    const store = seed([conv('a', 'algo fresco', 1), conv('b', 'marcante', 2)])
    const w = await mountSuspended(Page, { route: '/conversas' })

    await w.get('[aria-label="Apagar conversa: algo fresco"]').trigger('click')
    expect(w.text()).toContain('Apagar esta conversa?')
    await w.findAll('button').find(b => b.text() === 'Cancelar')!.trigger('click')
    expect(store.get('a')).toBeTruthy()

    await w.get('[aria-label="Apagar conversa: algo fresco"]').trigger('click')
    await w.findAll('button').find(b => b.text() === 'Apagar')!.trigger('click')
    await flushPromises()
    expect(store.get('a')).toBeUndefined()
    expect(w.findAll('.list__title').map(t => t.text())).toEqual(['marcante'])
    expect(w.get('[role="status"]').text()).toBe('Conversa apagada.')
    w.unmount()
  })
})

describe('retomar conversa', () => {
  it('restaura a posição de rolagem', async () => {
    seed([conv('a', 'oi', 1)])
    saveScroll('a', 123)
    expect(loadScroll('a')).toBe(123)
    const w = await mountSuspended(Conversa, { route: '/conversa/a', attachTo: document.body })
    await flushPromises()
    expect((w.get('[role="log"]').element as HTMLElement).scrollTop).toBe(123)
    w.unmount()
  })

  it('sugestões de uma resposta antiga não aparecem', async () => {
    const c = conv('a', 'oi', 1)
    c.messages.push({
      id: 'a_r', role: 'assistant', status: 'complete', createdAt: iso(1),
      parts: [{ type: 'text', text: 'Olá!' }, { type: 'suggestions', items: [{ id: 's', label: 'Mais doce' }] }],
    })
    seed([c])
    const w = await mountSuspended(Conversa, { route: '/conversa/a', attachTo: document.body })
    await flushPromises()
    expect(w.text()).toContain('Olá!')
    expect(w.find('[aria-label="Sugestões de resposta"]').exists()).toBe(false)
    w.unmount()
  })
})
