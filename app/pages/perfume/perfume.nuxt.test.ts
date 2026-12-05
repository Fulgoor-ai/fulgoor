import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import Page from './[slug].vue'

const nothing = (statusCode: number) => () => {
  throw createError({ statusCode, statusMessage: 'x' })
}

registerEndpoint('/api/catalog/products/khamrah', () => exampleProducts.find(p => p.slug === 'khamrah'))
registerEndpoint('/api/catalog/products/ameer-al-oudh-intense-oud-edicao-inverno', () => exampleProducts.find(p => p.slug === 'ameer-al-oudh-intense-oud-edicao-inverno'))
registerEndpoint('/api/catalog/products/badee-al-oud', () => exampleProducts.find(p => p.slug === 'badee-al-oud'))
registerEndpoint('/api/catalog/products/asad', () => exampleProducts.find(p => p.slug === 'asad'))
registerEndpoint('/api/catalog/products/yara', () => exampleProducts.find(p => p.slug === 'yara'))
registerEndpoint('/api/catalog/products/nao-existe', nothing(404))
registerEndpoint('/api/catalog/products/quebrado', nothing(500))

afterEach(() => {
  clearNuxtData()
  document.body.innerHTML = ''
})

async function open(slug: string) {
  const w = await mountSuspended(Page, { route: `/perfume/${slug}`, attachTo: document.body })
  await flushPromises()
  return w
}

describe('/perfume/[slug]', () => {
  it('sucesso: marca, nome, versão, preço, descrição, notas, acordes e ocasião', async () => {
    const w = await open('khamrah')
    expect(w.get('h1').text()).toBe('Khamrah')
    expect(w.text()).toContain('Lattafa')
    expect(w.text()).toContain('Eau de Parfum')
    expect(w.text()).toContain('a partir de')
    expect(w.text().replaceAll('\u00a0', ' ')).toContain('R$ 39,00')
    expect(w.text()).toContain('calda de tâmara')
    const labels = w.findAll('.section-label').map(h => h.text())
    expect(labels).toEqual(['Notas', 'Acordes', 'Ocasião'])
    expect(w.findAll('[role="meter"]')).toHaveLength(4)
    w.unmount()
  })

  it('perfume sem acordes não mostra a seção vazia', async () => {
    const w = await open('yara')
    expect(w.findAll('.section-label').map(h => h.text())).toEqual(['Notas', 'Ocasião'])
    w.unmount()
  })

  it('404: "Esse perfume não está disponível por aqui" com ação para voltar à conversa', async () => {
    const w = await open('nao-existe')
    expect(w.get('h1').text()).toBe('Esse perfume não está disponível por aqui')
    expect(w.get('button').text()).toBe('Voltar à conversa')
    expect(w.find('[role="meter"]').exists()).toBe(false)
    w.unmount()
  })

  it('erro: mensagem com "Tentar de novo" que busca outra vez', async () => {
    const w = await open('quebrado')
    expect(w.get('[role="alert"]').text()).toContain('Não conseguimos carregar o perfume')
    const retry = w.get('button')
    expect(retry.text()).toBe('Tentar de novo')
    await retry.trigger('click')
    await flushPromises()
    expect(w.find('[role="alert"]').exists()).toBe(true)
    w.unmount()
  })

  it('a imagem tem proporção fixa 16:9 (sem layout shift)', async () => {
    const w = await open('khamrah')
    expect(w.find('.image--16-9').exists()).toBe(true)
    w.unmount()
  })
})

describe('/perfume/[slug] — adicionar ao kit', () => {
  const kit = () => {
    const k = useKitStore()
    k.items = []
    k.hydrated = true
    return k
  }

  it('um só decant: "Adicionar ao kit" adiciona direto e avisa', async () => {
    const k = kit()
    const w = await open('yara')
    const button = w.findAll('button').find(b => b.text() === 'Adicionar ao kit')!
    await button.trigger('click')
    expect(k.has('yara')).toBe(true)
    expect(useToast().toasts.value.map(t => t.message)).toContain('Adicionado ao kit')
    await flushPromises()
    expect(w.text()).toContain('No seu kit')
    w.unmount()
  })

  it('mais de um decant seria escolhido no seletor; aqui o perfume já no kit mostra "No seu kit"', async () => {
    const k = kit()
    const s = exampleProducts.find(p => p.slug === 'khamrah')!
    k.add({ ...s, image: null, fromPriceCents: 3900, availability: s.presentations[0]!.availability }, s.presentations[0]!.id)
    const w = await open('khamrah')
    expect(w.text()).toContain('No seu kit')
    expect(w.findAll('button').some(b => b.text() === 'Adicionar ao kit')).toBe(false)
    w.unmount()
  })

  it('kit cheio: explica o motivo e oferece "Ver kit"', async () => {
    const k = kit()
    for (const slug of ['asad', 'hawas-ice', 'amber-oud-gold', 'oud-for-glory']) {
      const s = exampleProducts.find(p => p.slug === slug)!
      k.add({ ...s, image: null, fromPriceCents: 1, availability: s.presentations[0]!.availability }, s.presentations[0]!.id)
    }
    const w = await open('khamrah')
    expect(w.text()).toContain('Seu kit já tem 4 perfumes')
    expect(w.findAll('a').some(a => a.text() === 'Ver kit' && a.attributes('href') === '/kit')).toBe(true)
    w.unmount()
  })
})

describe('/perfume/[slug] — disponibilidade por apresentação', () => {
  beforeEach(() => {
    const k = useKitStore()
    k.items = []
    k.hydrated = true
  })

  const buttons = (w: Awaited<ReturnType<typeof open>>) => w.findAll('button').map(b => b.text())

  it('lista cada apresentação com preço e estado', async () => {
    const w = await open('khamrah')
    const options = w.findAll('.detail__option').map(o => o.text().replaceAll('\u00a0', ' '))
    expect(options).toHaveLength(2)
    expect(options[0]).toContain('Decant de 5 ml')
    expect(options[0]).toContain('Pronta entrega')
    expect(options[1]).toContain('Frasco de 100 ml')
    expect(options[1]).toContain('Sob encomenda')
    w.unmount()
  })

  it('ready/on_order: ação "Adicionar ao kit"', async () => {
    const w = await open('khamrah')
    expect(buttons(w)).toContain('Adicionar ao kit')
    w.unmount()
  })

  it('frasco: não vai ao kit, explica o crédito', async () => {
    const w = await open('asad')
    await w.findAll('input[type="radio"]')[1]!.setValue(true)
    expect(buttons(w)).not.toContain('Adicionar ao kit')
    expect(w.text()).toContain('crédito do kit')
    w.unmount()
  })

  it('interest_list: ação "Quero ser avisado"', async () => {
    const w = await open('ameer-al-oudh-intense-oud-edicao-inverno')
    expect(buttons(w)).toContain('Quero ser avisado')
    expect(buttons(w)).not.toContain('Adicionar ao kit')
    w.unmount()
  })

  it('unavailable: botão desabilitado com o motivo', async () => {
    const w = await open('badee-al-oud')
    const button = w.findAll('button').find(b => b.text() === 'Indisponível')!
    expect(button.attributes('disabled')).toBeDefined()
    expect(button.attributes('aria-describedby')).toBe('unavailable-reason')
    expect(w.get('#unavailable-reason').text()).toContain('indisponível')
    w.unmount()
  })
})
