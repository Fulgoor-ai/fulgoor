import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { exampleProducts } from '#catalog/examples/products'
import Page from './[slug].vue'

const nothing = (statusCode: number) => () => {
  throw createError({ statusCode, statusMessage: 'x' })
}

registerEndpoint('/api/catalog/products/khamrah', () => exampleProducts.find(p => p.slug === 'khamrah'))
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
    const labels = w.findAll('h2').map(h => h.text())
    expect(labels).toEqual(['Notas', 'Acordes', 'Ocasião'])
    expect(w.findAll('[role="meter"]')).toHaveLength(4)
    w.unmount()
  })

  it('perfume sem acordes não mostra a seção vazia', async () => {
    const w = await open('yara')
    expect(w.findAll('h2').map(h => h.text())).toEqual(['Notas', 'Ocasião'])
    w.unmount()
  })

  it('404: "Não encontramos esse perfume" com ação para voltar à conversa', async () => {
    const w = await open('nao-existe')
    expect(w.get('h1').text()).toBe('Não encontramos esse perfume')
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
