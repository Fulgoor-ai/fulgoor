import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import Page from './index.vue'
import HowItWorks from '../components/HowItWorks.vue'
import { useConversationStore } from '../../layers/conversation/app/stores/conversation'
import { createMockServer } from '../../layers/conversation/test/support/mockServer'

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
  vi.stubGlobal('fetch', createMockServer({ delayMs: 10 }).fetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function mountHome(route = '/') {
  const w = await mountSuspended(Page, { route, attachTo: document.body })
  await flushPromises()
  return w
}

const firstMessage = () => Object.values(useConversationStore().conversations)[0]?.messages[0]
const currentPath = () => useRouter().currentRoute.value.path

describe('home', () => {
  it('título, pergunta da IA, seletor de sensação e atalhos (sem "Perfumes alemães")', async () => {
    const w = await mountHome()
    expect(w.get('h1').text()).toContain('descoberta')
    expect(w.get('h1 em').text()).toBe('descoberta')
    expect(w.text()).toContain('Como você gostaria de se sentir com seu próximo perfume?')
    const picker = w.get('[aria-label="Como você gostaria de se sentir"]')
    expect(picker.findAll('button').map(b => b.text())).toEqual(['Frescor', 'Intensidade', 'Personalidade'])
    expect(w.get('[aria-label="Sugestões de resposta"]').findAll('button').length).toBeGreaterThan(0)
    expect(w.text()).not.toMatch(/alemães/i)
    w.unmount()
  })

  it('tocar numa sensação cria a conversa, envia e navega para /conversa/[id]', async () => {
    const w = await mountHome()
    await w.get('[aria-label="Como você gostaria de se sentir"]').findAll('button')[0]!.trigger('click')
    await until(() => currentPath().startsWith('/conversa/'))
    expect(firstMessage()).toMatchObject({ role: 'user', parts: [{ type: 'text', text: 'Quero um perfume com frescor, leve e limpo' }] })
    expect(currentPath()).toBe(`/conversa/${Object.keys(useConversationStore().conversations)[0]}`)
    w.unmount()
  })

  it('tocar num atalho faz o mesmo', async () => {
    const w = await mountHome()
    await w.get('[aria-label="Sugestões de resposta"]').findAll('button')[1]!.trigger('click')
    await until(() => currentPath().startsWith('/conversa/'))
    expect(firstMessage()?.parts[0]).toEqual({ type: 'text', text: 'Quero um perfume doce para usar à noite' })
    w.unmount()
  })

  it('texto digitado no composer também inicia a conversa', async () => {
    const w = await mountHome()
    await w.get('textarea').setValue('algo para dar de presente')
    await w.get('form').trigger('submit')
    await until(() => currentPath().startsWith('/conversa/'))
    expect(firstMessage()?.parts[0]).toEqual({ type: 'text', text: 'algo para dar de presente' })
    w.unmount()
  })

  it('?q= preenche o composer e não envia', async () => {
    const w = await mountHome('/?q=Quero%20mais%20uma%20op%C3%A7%C3%A3o')
    expect((w.get('textarea').element as HTMLTextAreaElement).value).toBe('Quero mais uma opção')
    expect(Object.keys(useConversationStore().conversations)).toHaveLength(0)
    w.unmount()
  })
})

describe('HowItWorks', () => {
  it('lista ordenada com 3 passos e numerais decorativos ocultos', async () => {
    const w = await mountSuspended(HowItWorks)
    expect(w.get('ol').findAll('li')).toHaveLength(3)
    const numerals = w.findAll('.how__number')
    expect(numerals).toHaveLength(3)
    for (const n of numerals) expect(n.attributes('aria-hidden')).toBe('true')
    expect(w.get('section').attributes('id')).toBe('como-funciona')
  })
})
