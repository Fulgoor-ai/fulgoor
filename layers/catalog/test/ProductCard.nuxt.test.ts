import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import { toSummary } from '../../conversation/server/scenarios/products'
import ProductCard from '../app/components/ProductCard.vue'
import Notes from '../app/components/Notes.vue'
import Accords from '../app/components/Accords.vue'
import Occasion from '../app/components/Occasion.vue'

const bySlug = (slug: string) => exampleProducts.find(p => p.slug === slug)!
const summary = (slug: string) => toSummary(bySlug(slug))
/** `Intl` separa o R$ do valor com espaço não separável. */
const text = (w: { text: () => string }) => w.text().replaceAll('\u00a0', ' ')

describe('CatalogProductCard', () => {
  it('compact: imagem 1:1, marca, nome, preço "a partir de" e seta', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('khamrah') } })
    expect(w.classes()).toContain('product-card--compact')
    expect(w.text()).toContain('Lattafa')
    expect(w.text()).toContain('Khamrah')
    expect(w.text()).toContain('a partir de')
    expect(text(w)).toContain('R$ 39,00')
    expect(w.find('.product-card__arrow').exists()).toBe(true)
    expect(w.find('.product-card__badge').exists()).toBe(false)
    expect(w.find('.notes').exists()).toBe(false)
  })

  it('emite select com o perfume ao clicar', async () => {
    const product = summary('asad')
    const w = await mountSuspended(ProductCard, { props: { product } })
    await w.get('button.stretched-link').trigger('click')
    expect(w.emitted('select')).toEqual([[product]])
  })

  it('compact tem um único elemento interativo principal', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('asad') } })
    expect(w.findAll('button, a, input, select, textarea')).toHaveLength(1)
  })

  it('compare: soma as barras de nota quando há perfil', async () => {
    const product = { ...summary('khamrah'), profile: bySlug('khamrah').profile }
    const w = await mountSuspended(ProductCard, { props: { product, variant: 'compare' } })
    expect(w.classes()).toContain('product-card--compare')
    expect(w.findAll('[role="meter"]')).toHaveLength(4)
  })

  it('compare sem perfil cai no compacto, sem barras', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('khamrah'), variant: 'compare' } })
    expect(w.find('.notes').exists()).toBe(false)
  })

  it('recommendation: selo, motivo e slot #actions acima do link', async () => {
    const w = await mountSuspended(ProductCard, {
      props: { product: summary('hawas-ice'), variant: 'recommendation', reason: 'Fresco e leve para o calor.' },
      slots: { actions: () => 'Adicionar decante' },
    })
    expect(w.classes()).toContain('product-card--recommendation')
    expect(w.get('.product-card__badge').text()).toBe('Combina com você')
    expect(w.text()).toContain('Por que combina com você')
    expect(w.text()).toContain('Fresco e leve para o calor.')
    expect(w.get('.product-card__actions').text()).toBe('Adicionar decante')
    expect(w.find('.product-card__arrow').exists()).toBe(false)
  })

  it('recommendation sem slot não desenha o bloco de ações', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('asad'), variant: 'recommendation' } })
    expect(w.find('.product-card__actions').exists()).toBe(false)
  })

  it('perfume sem imagem mostra o fallback e não quebra', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('ameer-al-oudh-intense-oud-edicao-inverno') } })
    expect(w.find('img').exists()).toBe(false)
    expect(w.text()).toContain('Ameer Al Oudh Intense Oud Edição Especial de Inverno')
  })

  it('nome longo limita a 2 linhas por CSS e não perde o texto', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('ameer-al-oudh-intense-oud-edicao-inverno') } })
    const link = w.get('.product-card__link')
    expect(link.text().length).toBeGreaterThanOrEqual(40)
  })

  it('preço acima de R$ 1.000 formata em reais', async () => {
    const product = { ...summary('amber-oud-gold'), fromPriceCents: 129900 }
    const w = await mountSuspended(ProductCard, { props: { product } })
    expect(text(w)).toContain('R$ 1.299,00')
  })
})

describe('CatalogNotes', () => {
  it('uma barra por dimensão, com nome e valor acessíveis em português', async () => {
    const w = await mountSuspended(Notes, { props: { profile: { sweetness: 0.9, freshness: 0.1, intensity: 0.5, longevity: 0.7 } } })
    const meters = w.findAll('[role="meter"]')
    expect(meters).toHaveLength(4)
    const text = w.text()
    for (const label of ['Doçura', 'Frescor', 'Intensidade', 'Fixação']) expect(text).toContain(label)
    expect(meters.map(m => m.attributes('aria-valuetext'))).toEqual(['alta', 'baixa', 'média', 'alta'])
  })
})

describe('CatalogAccords e CatalogOccasion', () => {
  it('acordes em português com ícone', async () => {
    const w = await mountSuspended(Accords, { props: { accords: ['warm', 'oud'] } })
    expect(w.text()).toContain('Quente')
    expect(w.text()).toContain('Oud')
    expect(w.findAll('li')).toHaveLength(2)
  })

  it('sem acordes não renderiza nada', async () => {
    const w = await mountSuspended(Accords, { props: { accords: [] } })
    expect(w.find('ul').exists()).toBe(false)
  })

  it('ocasiões em português', async () => {
    const w = await mountSuspended(Occasion, { props: { occasions: ['work', 'gym'] } })
    expect(w.text()).toContain('Trabalho')
    expect(w.text()).toContain('Academia')
  })

  it('sem ocasiões não renderiza nada', async () => {
    const w = await mountSuspended(Occasion, { props: { occasions: [] } })
    expect(w.find('ul').exists()).toBe(false)
  })

  it('mostra a disponibilidade do perfume; "availability" tem precedência (apresentação escolhida)', async () => {
    const w = await mountSuspended(ProductCard, { props: { product: summary('khamrah') } })
    expect(w.get('[data-state]').text()).toContain('Pronta entrega')

    const chosen = await mountSuspended(ProductCard, {
      props: { product: summary('khamrah'), availability: { state: 'on_order', leadTimeDays: { min: 12, max: 18 }, confirmedUntil: '2026-12-30T00:00:00.000Z' } },
    })
    expect(chosen.get('[data-state]').text()).toBe('Sob encomenda · chega em 12 a 18 dias')
  })
})
