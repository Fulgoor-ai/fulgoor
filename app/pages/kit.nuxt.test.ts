import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import Page from './kit.vue'
import Layout from '../layouts/default.vue'
import { useKitStore } from '../../layers/kit/app/stores/kit'
import { KIT_STORAGE_KEY } from '../../layers/kit/app/utils/kitStorage'

for (const p of exampleProducts) registerEndpoint(`/api/catalog/products/${p.slug}`, () => p)

const toSummary = (slug: string) => {
  const p = exampleProducts.find(x => x.slug === slug)!
  return {
    id: p.id, slug: p.slug, brand: p.brand, name: p.name, image: p.images[0] ?? null,
    fromPriceCents: 0, availability: p.presentations[0]!.availability, presentations: p.presentations,
  }
}

function fill(slugs: string[]) {
  const kit = useKitStore()
  kit.items = []
  kit.hydrated = true
  for (const slug of slugs) {
    const s = toSummary(slug)
    kit.add(s, s.presentations[0]!.id, `Motivo de ${slug}`)
  }
  return kit
}

beforeEach(() => {
  localStorage.clear()
})
afterEach(() => {
  clearNuxtData()
  document.body.innerHTML = ''
})

async function open() {
  const w = await mountSuspended(Page, { route: '/kit', attachTo: document.body })
  await flushPromises()
  await flushPromises()
  return w
}

describe('/kit', () => {
  it('antes de hidratar mostra carregando, não "vazio"', async () => {
    const kit = useKitStore()
    kit.items = []
    kit.hydrated = false
    kit.hydrate = () => {} // o plugin de restauração rodaria depois do mount; aqui simulamos a primeira pintura
    const w = await mountSuspended(Page, { route: '/kit' })
    expect(w.text()).not.toContain('Seu kit ainda está vazio')
    expect(w.find('[aria-busy="true"]').exists()).toBe(true)
    w.unmount()
  })

  it('kit vazio: mensagem e ação "Descobrir perfumes"', async () => {
    fill([])
    const w = await open()
    expect(w.text()).toContain('Seu kit ainda está vazio')
    const action = w.get('a')
    expect(action.text()).toBe('Descobrir perfumes')
    expect(action.attributes('href')).toBe('/')
    expect(w.find('[aria-label="Resumo do kit"]').exists()).toBe(false)
    w.unmount()
  })

  it('kit parcial: cards com motivo, uma vaga por lugar livre e resumo', async () => {
    fill(['khamrah', 'asad'])
    const w = await open()
    expect(w.get('h1').text()).toBe('Perfumes que esbanjam a sua personalidade')
    expect(w.findAll('article')).toHaveLength(2)
    expect(w.text()).toContain('Motivo de khamrah')
    expect(w.findAll('button').filter(b => b.text() === 'Adicionar outra')).toHaveLength(2)
    expect(w.findAll('button').filter(b => b.text() === 'Trocar')).toHaveLength(0)
    expect(w.get('[aria-label="Resumo do kit"]').text()).toContain('2 de 4')
    const pay = w.get('[aria-label="Resumo do kit"] a')
    expect(pay.text()).toBe('Revisar e pagar')
    expect(pay.attributes('href')).toBe('/kit/pagamento')
    w.unmount()
  })

  it('kit cheio: sem vagas e com "Trocar" em cada item', async () => {
    fill(['khamrah', 'asad', 'hawas-ice', 'yara'])
    const w = await open()
    expect(w.findAll('button').filter(b => b.text() === 'Adicionar outra')).toHaveLength(0)
    expect(w.findAll('button').filter(b => b.text() === 'Trocar')).toHaveLength(4)
    expect(w.get('[aria-label="Resumo do kit"]').text()).toContain('4 de 4')
    w.unmount()
  })

  it('remover tem desfazer, anunciado, e devolve o item à mesma posição', async () => {
    const kit = fill(['khamrah', 'asad', 'hawas-ice'])
    const w = await open()
    const remover = w.findAll('button').filter(b => b.text() === 'Remover')
    await remover[1]!.trigger('click')
    await flushPromises()

    expect(kit.items.map(i => i.slug)).toEqual(['khamrah', 'hawas-ice'])
    const region = w.get('[role="status"]')
    expect(region.attributes('aria-live')).toBe('polite')
    expect(region.text()).toContain('Removemos Asad do seu kit.')

    await region.get('button').trigger('click')
    await flushPromises()
    expect(kit.items.map(i => i.slug)).toEqual(['khamrah', 'asad', 'hawas-ice'])
    expect(w.get('[role="status"]').text()).toBe('')
    w.unmount()
  })

  it('o que fica salvo no aparelho não tem preço', async () => {
    fill(['khamrah'])
    expect(localStorage.getItem(KIT_STORAGE_KEY)).not.toMatch(/price|availability/i)
  })

  it('a contagem do carrinho no header acompanha o kit, sem recarregar', async () => {
    const kit = fill([])
    const w = await mountSuspended(Layout, { route: '/kit', slots: { default: () => 'conteúdo' } })
    expect(w.find('[aria-label^="Carrinho"]').exists()).toBe(false)

    const s = toSummary('khamrah')
    kit.add(s, s.presentations[0]!.id)
    await flushPromises()
    expect(w.get('[aria-label^="Carrinho"]').attributes('aria-label')).toContain('1')

    kit.remove('khamrah')
    await flushPromises()
    expect(w.find('[aria-label^="Carrinho"]').exists()).toBe(false)
    w.unmount()
  })
})
