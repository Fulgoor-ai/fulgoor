import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiIconButton from '../app/components/ui/IconButton.vue'

describe('UiIconButton', () => {
  it('renderiza <button type="button"> com o label como nome acessível', async () => {
    const w = await mountSuspended(UiIconButton, { props: { label: 'Abrir menu', icon: 'lucide:menu' } })
    const el = w.get('button')
    expect(el.attributes('type')).toBe('button')
    expect(el.attributes('aria-label')).toBe('Abrir menu')
    expect(w.get('.icon').attributes('aria-hidden')).toBe('true')
  })

  it('vira link com `to`', async () => {
    const w = await mountSuspended(UiIconButton, { props: { label: 'Voltar', icon: 'lucide:arrow-left', to: '/' } })
    expect(w.find('button').exists()).toBe(false)
    const el = w.get('a')
    expect(el.attributes('href')).toBe('/')
    expect(el.attributes('aria-label')).toBe('Voltar')
  })

  it('badge entra no nome acessível e o selo visual é aria-hidden', async () => {
    const w = await mountSuspended(UiIconButton, {
      props: { label: 'Carrinho', icon: 'lucide:shopping-bag', badge: 2 },
    })
    expect(w.get('button').attributes('aria-label')).toBe('Carrinho, 2 itens')
    const badge = w.get('.icon-button__badge')
    expect(badge.text()).toBe('2')
    expect(badge.attributes('aria-hidden')).toBe('true')
  })

  it('badge no singular e badge zero', async () => {
    const one = await mountSuspended(UiIconButton, { props: { label: 'Carrinho', icon: 'lucide:shopping-bag', badge: 1 } })
    expect(one.get('button').attributes('aria-label')).toBe('Carrinho, 1 item')

    const zero = await mountSuspended(UiIconButton, { props: { label: 'Carrinho', icon: 'lucide:shopping-bag', badge: 0 } })
    expect(zero.get('button').attributes('aria-label')).toBe('Carrinho')
    expect(zero.find('.icon-button__badge').exists()).toBe(false)
  })

  it('emite clique e respeita disabled', async () => {
    let clicks = 0
    const w = await mountSuspended(UiIconButton, {
      props: { label: 'Menu', icon: 'lucide:menu' },
      attrs: { onClick: () => clicks++ },
    })
    await w.get('button').trigger('click')
    expect(clicks).toBe(1)

    const off = await mountSuspended(UiIconButton, { props: { label: 'Menu', icon: 'lucide:menu', disabled: true } })
    expect(off.get('button').attributes('disabled')).toBeDefined()
  })

  it('aplica a variante', async () => {
    const w = await mountSuspended(UiIconButton, { props: { label: 'Ver', icon: 'lucide:arrow-right', variant: 'soft' } })
    expect(w.get('button').classes()).toContain('icon-button--soft')
  })
})
