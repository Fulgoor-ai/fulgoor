import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, mockNuxtImport } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import type { ProductSummary } from '#catalog/types/product'
import Carousel from '../../conversation/app/components/parts/ProductCarousel.vue'
import ToastHost from '../../base/app/components/ui/ToastHost.vue'
import { useKitStore } from '../app/stores/kit'

const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

const summary = (slug: string): ProductSummary => {
  const p = exampleProducts.find(x => x.slug === slug)!
  return {
    id: p.id, slug: p.slug, brand: p.brand, name: p.name, image: p.images[0] ?? null,
    fromPriceCents: Math.min(...p.presentations.map(x => x.priceCents)),
    availability: p.presentations[0]!.availability, presentations: p.presentations,
  }
}

const mounted: Array<{ unmount: () => void }> = []

async function mountAll(slugs: string[]) {
  const products = slugs.map(summary)
  const carousel = await mountSuspended(Carousel, { props: { part: { type: 'product-carousel', products } }, attachTo: document.body })
  const host = await mountSuspended(ToastHost, { attachTo: document.body })
  mounted.push(carousel, host)
  await flushPromises()
  return { carousel, host }
}

const kitWith = (slugs: string[]) => {
  const kit = useKitStore()
  kit.items = []
  kit.hydrated = true
  for (const slug of slugs) {
    const s = summary(slug)
    kit.add(s, s.presentations[0]!.id)
  }
  return kit
}

beforeEach(() => {
  localStorage.clear()
  useToast().toasts.value = []
})
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount())
  document.body.innerHTML = ''
  navigateToMock.mockReset()
})

describe('carrossel: escolher decant', () => {
  it('"Escolher decant" abre a escolha com preço e disponibilidade; escolher adiciona e avisa', async () => {
    const kit = kitWith([])
    const { carousel, host } = await mountAll(['khamrah', 'hawas-ice'])

    await carousel.findAll('button').find(b => b.text() === 'Escolher decant')!.trigger('click')
    const dialog = carousel.get('dialog')
    expect(dialog.attributes('open')).toBeDefined()
    expect(dialog.text()).toContain('Decant de 5 ml')
    expect(dialog.text()).toContain('Pronta entrega')
    expect(dialog.text().replaceAll(' ', ' ')).toContain('R$ 39,00')
    expect(dialog.text()).not.toContain('100 ml') // só decants

    await dialog.get('button[aria-label^="Adicionar decant"]').trigger('click')
    await flushPromises()
    expect(kit.has('khamrah')).toBe(true)
    expect(host.get('[role="status"]').text()).toContain('Adicionado ao kit')
    expect(dialog.attributes('open')).toBeUndefined()
  })

  it('o botão do card não aciona a navegação do card', async () => {
    kitWith([])
    const { carousel } = await mountAll(['khamrah'])
    await carousel.findAll('button').find(b => b.text() === 'Escolher decant')!.trigger('click')
    expect(navigateToMock).not.toHaveBeenCalled()
    // e não há botão dentro de botão
    expect(carousel.findAll('button button')).toHaveLength(0)
  })

  it('"Ver kit" no aviso abre /kit', async () => {
    kitWith([])
    const { carousel, host } = await mountAll(['khamrah'])
    await carousel.findAll('button').find(b => b.text() === 'Escolher decant')!.trigger('click')
    await carousel.get('dialog button[aria-label^="Adicionar decant"]').trigger('click')
    await flushPromises()
    await host.findAll('button').find(b => b.text() === 'Ver kit')!.trigger('click')
    expect(navigateToMock).toHaveBeenCalledWith('/kit')
  })

  it('"Desfazer" no aviso tira o perfume do kit', async () => {
    const kit = kitWith([])
    const { carousel, host } = await mountAll(['khamrah'])
    await carousel.findAll('button').find(b => b.text() === 'Escolher decant')!.trigger('click')
    await carousel.get('dialog button[aria-label^="Adicionar decant"]').trigger('click')
    await flushPromises()
    expect(kit.has('khamrah')).toBe(true)
    await host.findAll('button').find(b => b.text() === 'Desfazer')!.trigger('click')
    expect(kit.has('khamrah')).toBe(false)
  })

  it('perfume que já está no kit mostra "No kit" em vez do botão', async () => {
    kitWith(['khamrah'])
    const { carousel } = await mountAll(['khamrah', 'asad'])
    expect(carousel.text()).toContain('No kit')
    expect(carousel.findAll('button').filter(b => b.text() === 'Escolher decant')).toHaveLength(1)
  })

  it('kit cheio: explica o motivo no aviso, com "Ver kit", e não abre a escolha', async () => {
    kitWith(['khamrah', 'asad', 'hawas-ice', 'yara'])
    const { carousel, host } = await mountAll(['amber-oud-gold'])
    await carousel.findAll('button').find(b => b.text() === 'Escolher decant')!.trigger('click')
    expect(host.get('[role="status"]').text()).toContain('Seu kit já tem 4 perfumes')
    expect(host.findAll('button').map(b => b.text())).toContain('Ver kit')
    expect(carousel.find('dialog').exists()).toBe(false) // nem chegou a abrir
  })

  it('encomenda entra com o prazo visível; lista de interesse e indisponível não entram', async () => {
    const kit = kitWith([])
    const { carousel } = await mountAll(['amber-oud-gold', 'ameer-al-oudh-intense-oud-edicao-inverno', 'badee-al-oud'])
    const choose = carousel.findAll('button').filter(b => b.text() === 'Escolher decant')

    await choose[0]!.trigger('click')
    expect(carousel.get('dialog').text()).toContain('Sob encomenda · chega em 10 a 18 dias')
    await carousel.get('dialog button[aria-label^="Adicionar decant"]').trigger('click')
    await flushPromises()
    expect(kit.has('amber-oud-gold')).toBe(true)

    await choose[1]!.trigger('click')
    const interest = carousel.get('dialog')
    expect(interest.text()).toContain('Lista de interesse')
    expect(interest.find('button[aria-label^="Adicionar decant"]').exists()).toBe(false)
    expect(kit.has('ameer-al-oudh-intense-oud-edicao-inverno')).toBe(false)

    await choose[2]!.trigger('click')
    const gone = carousel.get('dialog')
    expect(gone.text()).toContain('Indisponível')
    expect(gone.find('button[aria-label^="Adicionar decant"]').exists()).toBe(false)
  })
})

describe('UiToast', () => {
  it('é anunciado (role=status, polite), some sozinho e não move o foco', async () => {
    vi.useFakeTimers()
    const host = await mountSuspended(ToastHost, { attachTo: document.body })
    mounted.push(host)
    const input = document.createElement('input')
    document.body.append(input)
    input.focus()

    const { show } = useToast()
    show({ message: 'Olá' })
    await nextTick()
    const region = host.get('[role="status"]')
    expect(region.attributes('aria-live')).toBe('polite')
    expect(region.text()).toContain('Olá')
    expect(document.activeElement).toBe(input)

    vi.advanceTimersByTime(4100)
    await nextTick()
    expect(region.text()).toBe('')
    vi.useRealTimers()
  })

  it('tocar numa ação chama a função e fecha o aviso', async () => {
    const host = await mountSuspended(ToastHost, { attachTo: document.body })
    mounted.push(host)
    const onClick = vi.fn()
    useToast().show({ message: 'Feito', actions: [{ label: 'Desfazer', onClick }] })
    await nextTick()
    await host.get('button').trigger('click')
    expect(onClick).toHaveBeenCalledOnce()
    expect(host.find('.toast').exists()).toBe(false)
  })
})
