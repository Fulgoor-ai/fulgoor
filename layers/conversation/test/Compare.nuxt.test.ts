import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import type { ProductSummary } from '#catalog/types/product'
import Page from '../../../app/pages/conversa/[id].vue'
import ComparePicker from '../app/components/ComparePicker.vue'
import { useConversationStore } from '../app/stores/conversation'
import { compareMessage, lastCarouselProducts } from '../app/utils/compare'
import { createMockServer } from './support/mockServer'

const summary = (slug: string): ProductSummary => {
  const p = exampleProducts.find(x => x.slug === slug)!
  return {
    id: p.id, slug: p.slug, brand: p.brand, name: p.name, image: null,
    fromPriceCents: 1000, availability: p.presentations[0]!.availability, presentations: p.presentations,
  }
}
const four = ['khamrah', 'asad', 'hawas-ice', 'yara'].map(summary)

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout')
    await new Promise(r => setTimeout(r, 5))
  }
}

beforeEach(() => {
  localStorage.clear()
  useConversationStore().conversations = {}
  vi.stubGlobal('fetch', createMockServer({ delayMs: 5 }).fetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('compare utils', () => {
  it('usa o último carrossel e monta a frase em português', () => {
    const msg = (id: string, products: ProductSummary[]) => ({
      id, role: 'assistant' as const, status: 'complete' as const, createdAt: '2026-12-05T10:00:00.000Z',
      parts: [{ type: 'product-carousel' as const, products }],
    })
    expect(lastCarouselProducts([msg('1', four.slice(0, 2)), msg('2', four.slice(1))])).toHaveLength(3)
    expect(lastCarouselProducts([])).toEqual([])
    expect(compareMessage(four.slice(0, 3))).toBe('Comparar Khamrah, Asad e Hawas Ice')
  })
})

describe('ConversationComparePicker', () => {
  it('com 4 perfumes escolhe 3 e envia só eles; o 4º fica bloqueado', async () => {
    const w = await mountSuspended(ComparePicker, { props: { products: four } })
    const chips = w.findAll('.chip')
    for (const c of chips.slice(0, 3)) await c.trigger('click')
    expect(chips[3]!.attributes('disabled')).toBeDefined()
    await w.findAll('button').find(b => b.text() === 'Comparar')!.trigger('click')
    expect((w.emitted('compare')![0]![0] as ProductSummary[]).map(p => p.slug)).toEqual(['khamrah', 'asad', 'hawas-ice'])
  })

  it('com 1 escolhido "Comparar" fica desabilitado e a explicação está associada', async () => {
    const w = await mountSuspended(ComparePicker, { props: { products: four } })
    await w.findAll('.chip')[0]!.trigger('click')
    const button = w.findAll('button').find(b => b.text() === 'Comparar')!
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('aria-describedby')).toBe('compare-help')
    expect(w.get('#compare-help').text()).toContain('de 2 a 3 perfumes')
    await button.trigger('click')
    expect(w.emitted('compare')).toBeUndefined()
  })
})

describe('fluxo "Comparar fragrâncias"', () => {
  it('com 3 no carrossel envia a comparação; os cards aparecem lado a lado com barras com nome e valor', async () => {
    const store = useConversationStore()
    const id = store.create()
    const w = await mountSuspended(Page, { route: `/conversa/${id}`, attachTo: document.body })

    await w.get('textarea').setValue('algo para o trabalho')
    await w.get('form').trigger('submit')
    await until(() => store.get(id)!.messages.at(-1)?.status === 'complete')
    await flushPromises()

    const chip = w.findAll('[aria-label="Sugestões de resposta"] button').find(b => b.text() === 'Comparar fragrâncias')!
    await chip.trigger('click')
    await flushPromises()
    const sent = store.get(id)!.messages.filter(m => m.role === 'user').at(-1)!
    expect(sent.parts[0]).toMatchObject({ type: 'text' })
    expect((sent.parts[0] as { text: string }).text).toMatch(/^Comparar .+ e .+/)

    await until(() => store.get(id)!.messages.at(-1)?.status === 'complete')
    await flushPromises()
    await until(() => w.findAll('.product-card--compare').length >= 2) // a parte carrega sob demanda
    const cards = w.findAll('.product-card--compare')
    expect(cards.length).toBeGreaterThanOrEqual(2)
    for (const card of cards) {
      const meters = card.findAll('[role="meter"]')
      expect(meters).toHaveLength(4)
      for (const m of meters) {
        expect(m.attributes('aria-labelledby')).toBeTruthy()
        expect(m.attributes('aria-valuenow')).toBeDefined()
      }
    }
    w.unmount()
  })

  it('sem carrossel anterior, a sugestão "Comparar fragrâncias" não aparece', async () => {
    const store = useConversationStore()
    const id = store.create()
    const w = await mountSuspended(Page, { route: `/conversa/${id}`, attachTo: document.body })
    await w.get('textarea').setValue('quero ver a comparação')
    await w.get('form').trigger('submit')
    await until(() => store.get(id)!.messages.at(-1)?.status === 'complete')
    await flushPromises()
    // o cenário "comparison" não tem carrossel antes: nada para o chip comparar
    const labels = w.findAll('[aria-label="Sugestões de resposta"] button').map(b => b.text())
    expect(labels).not.toContain('Comparar fragrâncias')
    w.unmount()
  })
})
