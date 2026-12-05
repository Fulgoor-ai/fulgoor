// MIR-78: estrutura de acessibilidade da jornada (landmarks, h1, teclado, /ui).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import Layout from '../layouts/default.vue'
import Home from './index.vue'
import Conversas from './conversas.vue'
import Kit from './kit.vue'
import Detail from './perfume/[slug].vue'
import Conversa from './conversa/[id].vue'
import UiShowcase from './ui.vue'
import { useConversationStore } from '../../layers/conversation/app/stores/conversation'
import { createMockServer } from '../../layers/conversation/test/support/mockServer'

registerEndpoint('/api/catalog/products/khamrah', () => exampleProducts.find(p => p.slug === 'khamrah'))

beforeEach(() => {
  localStorage.clear()
  useConversationStore().conversations = {}
  vi.stubGlobal('fetch', createMockServer({ delayMs: 10 }).fetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
  clearNuxtData()
  document.body.innerHTML = ''
})

describe('landmarks', () => {
  it('o layout tem header, main e nav', async () => {
    const w = await mountSuspended(Layout, { slots: { default: () => 'conteúdo' }, attachTo: document.body })
    expect(w.findAll('header')).toHaveLength(1)
    expect(w.findAll('main')).toHaveLength(1)
    expect(w.find('nav').exists()).toBe(true)
    w.unmount()
  })
})

describe('um h1 por página', () => {
  const pages: Array<[string, () => Promise<{ route: string, component: object }>]> = [
    ['home', async () => ({ route: '/', component: Home })],
    ['minhas conversas', async () => ({ route: '/conversas', component: Conversas })],
    ['kit', async () => ({ route: '/kit', component: Kit })],
    ['detalhe', async () => ({ route: '/perfume/khamrah', component: Detail })],
    ['conversa', async () => {
      const id = useConversationStore().create()
      return { route: `/conversa/${id}`, component: Conversa }
    }],
  ]
  for (const [name, setup] of pages) {
    it(name, async () => {
      const { route, component } = await setup()
      const w = await mountSuspended(component, { route, attachTo: document.body })
      await flushPromises()
      expect(w.findAll('h1')).toHaveLength(1)
      expect(w.get('h1').text().length).toBeGreaterThan(0)
      w.unmount()
    })
  }
})

describe('teclado', () => {
  it('nada clicável fora de elementos nativos e sem tabindex positivo', async () => {
    const id = useConversationStore().create()
    await useConversationStore().send(id, 'algo fresco para o trabalho', { scenario: 'recommendation' })
    const w = await mountSuspended(Conversa, { route: `/conversa/${id}`, attachTo: document.body })
    await flushPromises()
    const html = w.html()
    expect(html).not.toMatch(/tabindex="[1-9]/)
    // Tudo que tem papel de botão/link é nativo (button/a) ou tem role + tabindex.
    for (const el of w.element.querySelectorAll('[role="button"],[role="link"]')) {
      expect(['BUTTON', 'A'].includes(el.tagName) || el.hasAttribute('tabindex')).toBe(true)
    }
    // Cada card do carrossel expõe uma ação por teclado.
    expect(w.findAll('a[href], button').length).toBeGreaterThan(3)
    w.unmount()
  })
})

describe('/ui', () => {
  it('sem a flag, responde 404', async () => {
    const config = useRuntimeConfig()
    expect(config.public.showUi).toBe(false)
    await mountSuspended(UiShowcase, { route: '/ui' }).catch(() => undefined)
    expect(useError().value).toMatchObject({ statusCode: 404 })
    await clearError()
  })
})
