import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppHeader from './AppHeader.vue'

describe('AppHeader', () => {
  it('mobile: botão de menu com rótulo, logo e links de desktop presentes no DOM para o CSS decidir', async () => {
    const w = await mountSuspended(AppHeader)
    expect(w.find('[aria-label="Abrir menu"]').exists()).toBe(true)
    expect(w.text()).toContain('Fulgoor')
    expect(w.findAll('nav a').map(a => a.text())).toEqual(['Como funciona', 'Minhas conversas'])
  })

  it('o botão de menu emite `menu`', async () => {
    const w = await mountSuspended(AppHeader)
    await w.get('[aria-label="Abrir menu"]').trigger('click')
    expect(w.emitted('menu')).toHaveLength(1)
  })

  it('variante "voltar": seta com aria-label "Voltar" no lugar do menu, emite `back`', async () => {
    const w = await mountSuspended(AppHeader, { props: { variant: 'back' } })
    expect(w.find('[aria-label="Abrir menu"]').exists()).toBe(false)
    await w.get('[aria-label="Voltar"]').trigger('click')
    expect(w.emitted('back')).toHaveLength(1)
  })

  it('sem itens no kit não há carrinho, mas o espaço dele continua reservado', async () => {
    const w = await mountSuspended(AppHeader, { props: { cartCount: 0 } })
    expect(w.find('[aria-label^="Carrinho"]').exists()).toBe(false)
    expect(w.find('.header__cart').exists()).toBe(true)
  })

  it('com itens, o carrinho mostra o número e o anuncia no rótulo', async () => {
    const w = await mountSuspended(AppHeader, { props: { cartCount: 3 } })
    const cart = w.get('[aria-label="Carrinho, 3 itens"]')
    expect(cart.text()).toContain('3')
    expect(cart.attributes('href')).toBe('/kit')
  })

  it('o carrinho aparece dentro do mesmo espaço reservado (nada muda de posição)', async () => {
    const empty = await mountSuspended(AppHeader, { props: { cartCount: 0 } })
    const full = await mountSuspended(AppHeader, { props: { cartCount: 2 } })
    const children = (w: typeof empty) => [...w.element.children].map(el => el.className.split(' ')[0])
    expect(children(full)).toEqual(children(empty))
  })

  it('o logo é um link para a home com nome acessível', async () => {
    const w = await mountSuspended(AppHeader)
    const logo = w.get('a[aria-label="Fulgoor, página inicial"]')
    expect(logo.attributes('href')).toBe('/')
  })
})
