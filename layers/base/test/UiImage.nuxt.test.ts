import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiImage from '../app/components/ui/Image.vue'

const base = { src: '/amostras/frasco.svg', alt: 'Frasco de perfume', ratio: '1/1' } as const

// happy-dom não baixa imagens e responde `complete = true` na hora.
// Num navegador, uma imagem lazy ainda não carregada tem `complete = false`.
const imageState = (complete: boolean, naturalWidth = 0) => {
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(complete)
  vi.spyOn(HTMLImageElement.prototype, 'naturalWidth', 'get').mockReturnValue(naturalWidth)
}

describe('UiImage', () => {
  beforeEach(() => imageState(false))
  afterEach(() => vi.restoreAllMocks())

  it('carregando: skeleton por cima, imagem escondida e aria-busy', async () => {
    const w = await mountSuspended(UiImage, { props: base })
    expect(w.get('.image').attributes('aria-busy')).toBe('true')
    expect(w.find('.skeleton').exists()).toBe(true)
    expect(w.get('img').classes()).toContain('image__img--hidden')
  })

  it('carregada: some o skeleton e a imagem aparece', async () => {
    const w = await mountSuspended(UiImage, { props: base })
    await w.get('img').trigger('load')
    expect(w.find('.skeleton').exists()).toBe(false)
    expect(w.get('img').classes()).not.toContain('image__img--hidden')
    expect(w.get('.image').attributes('aria-busy')).toBeUndefined()
  })

  it('erro: mostra fallback com o alt como nome acessível', async () => {
    const w = await mountSuspended(UiImage, { props: base })
    await w.get('img').trigger('error')
    expect(w.find('img').exists()).toBe(false)
    const fallback = w.get('.image__fallback')
    expect(fallback.attributes('role')).toBe('img')
    expect(fallback.attributes('aria-label')).toBe('Frasco de perfume')
  })

  it('src nulo: fallback direto, decorativo quando alt é vazio', async () => {
    const w = await mountSuspended(UiImage, { props: { ...base, src: null, alt: '' } })
    expect(w.find('img').exists()).toBe(false)
    expect(w.find('.skeleton').exists()).toBe(false)
    expect(w.get('.image__fallback').attributes('aria-hidden')).toBe('true')
  })

  it('trocar o src volta a carregar', async () => {
    const w = await mountSuspended(UiImage, { props: { ...base, src: null } })
    await w.setProps({ src: '/amostras/outra.svg' })
    expect(w.find('.skeleton').exists()).toBe(true)
  })

  it('proporção fixa, lazy por padrão e eager com priority', async () => {
    const lazy = await mountSuspended(UiImage, { props: { ...base, ratio: '4/3' } })
    expect(lazy.get('.image').classes()).toContain('image--4-3')
    expect(lazy.get('img').attributes('loading')).toBe('lazy')

    const eager = await mountSuspended(UiImage, { props: { ...base, priority: true } })
    expect(eager.get('img').attributes('loading')).toBe('eager')
    expect(eager.get('img').attributes('fetchpriority')).toBe('high')
  })

  it('serve a imagem sem passar pelo ipx (provider none)', async () => {
    const w = await mountSuspended(UiImage, { props: base })
    expect(w.get('img').attributes('src')).toBe('/amostras/frasco.svg')
  })
  it('imagem que carregou antes da hidratação não fica presa no skeleton', async () => {
    imageState(true, 400)
    const w = await mountSuspended(UiImage, { props: base })
    expect(w.find('.skeleton').exists()).toBe(false)
    expect(w.get('img').classes()).not.toContain('image__img--hidden')
  })

  it('imagem que falhou antes da hidratação mostra o fallback', async () => {
    imageState(true, 0)
    const w = await mountSuspended(UiImage, { props: base })
    expect(w.find('.image__fallback').exists()).toBe(true)
  })
})
