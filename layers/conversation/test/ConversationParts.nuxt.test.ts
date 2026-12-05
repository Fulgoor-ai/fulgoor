import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import type { ProductSummary } from '#catalog/types/product'
import Carousel from '../app/components/parts/ProductCarousel.vue'
import Suggestions from '../app/components/Suggestions.vue'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

const summary = (p: (typeof exampleProducts)[number]): ProductSummary => ({
  id: p.id,
  slug: p.slug,
  brand: p.brand,
  name: p.name,
  fromPriceCents: Math.min(...p.presentations.map(x => x.priceCents)),
  image: p.images[0] ?? null,
  availability: p.presentations[0]!.availability,
})

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount())
  document.body.innerHTML = ''
  navigateToMock.mockReset()
})

async function mountCarousel(count: number) {
  const products = exampleProducts.slice(0, count).map(summary)
  const w = await mountSuspended(Carousel, { props: { part: { type: 'product-carousel', products } }, attachTo: document.body })
  mounted.push(w)
  await flushPromises()
  return w
}

describe('parts/ProductCarousel', () => {
  it('renderiza um card compacto por perfume, dentro de um grupo nomeado', async () => {
    const w = await mountCarousel(3)
    expect(w.findAll('article')).toHaveLength(3)
    const group = w.get('[role="group"]')
    expect(group.attributes('aria-label')).toBe('Perfumes sugeridos')
    expect(group.attributes('aria-roledescription')).toBe('carrossel')
  })

  it('até 3 perfumes: sem setas', async () => {
    const w = await mountCarousel(3)
    expect(w.find('[aria-label="Próximos perfumes"]').exists()).toBe(false)
  })

  it('mais de 3: setas com nome acessível', async () => {
    const w = await mountCarousel(5)
    expect(w.find('[aria-label="Perfumes anteriores"]').exists()).toBe(true)
    expect(w.find('[aria-label="Próximos perfumes"]').exists()).toBe(true)
  })

  it('select abre /perfume/[slug]', async () => {
    const w = await mountCarousel(3)
    await w.findAll('article .product-card__link')[1]!.trigger('click')
    expect(navigateToMock).toHaveBeenCalledWith(`/perfume/${exampleProducts[1]!.slug}`)
  })

  it('setas do teclado movem o foco entre os cards', async () => {
    const w = await mountCarousel(3)
    const buttons = w.findAll('article .product-card__link').map(b => b.element as HTMLElement)
    buttons[0]!.focus()
    await w.get('[role="group"]').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(buttons[1])
    await w.get('[role="group"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(buttons[0])
    // no primeiro, "anterior" não faz nada
    await w.get('[role="group"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(buttons[0])
  })
})

describe('ConversationSuggestions', () => {
  const items = [
    { id: 'a', label: 'Mais doce', prompt: 'Quero algo mais doce' },
    { id: 'b', label: 'Comparar fragrâncias', kind: 'action' as const },
  ]

  it('grupo acessível com um botão por sugestão', async () => {
    const w = await mountSuspended(Suggestions, { props: { items } })
    expect(w.get('[role="group"]').attributes('aria-label')).toBe('Sugestões de resposta')
    expect(w.findAll('button').map(b => b.text())).toEqual(['Mais doce', 'Comparar fragrâncias'])
  })

  it('emite a sugestão escolhida', async () => {
    const w = await mountSuspended(Suggestions, { props: { items } })
    await w.findAll('button')[0]!.trigger('click')
    expect(w.emitted('select')?.[0]).toEqual([items[0]])
  })

  it('sem itens não renderiza nada', async () => {
    const w = await mountSuspended(Suggestions, { props: { items: [] } })
    expect(w.find('[role="group"]').exists()).toBe(false)
  })
})
