import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiButton from '../app/components/ui/Button.vue'

describe('UiButton', () => {
  it('renderiza <button type="button"> por padrão', async () => {
    const w = await mountSuspended(UiButton, { slots: { default: () => 'Adicionar decante' } })
    const el = w.get('button')
    expect(el.attributes('type')).toBe('button')
    expect(el.text()).toBe('Adicionar decante')
  })

  it('vira link quando recebe `to`', async () => {
    const w = await mountSuspended(UiButton, { props: { to: '/kit' }, slots: { default: () => 'Ver kit' } })
    expect(w.find('button').exists()).toBe(false)
    expect(w.get('a').attributes('href')).toBe('/kit')
  })

  it('loading desabilita, marca aria-busy e não dispara clique', async () => {
    let clicks = 0
    const w = await mountSuspended(UiButton, {
      props: { loading: true },
      attrs: { onClick: () => clicks++ },
      slots: { default: () => 'Enviar' },
    })
    const el = w.get('button')
    expect(el.attributes('disabled')).toBeDefined()
    expect(el.attributes('aria-busy')).toBe('true')
    await el.trigger('click')
    expect(clicks).toBe(0)
  })

  it('link desabilitado não tem href e é aria-disabled', async () => {
    const w = await mountSuspended(UiButton, { props: { to: '/kit', disabled: true } })
    const el = w.get('a')
    expect(el.attributes('href')).toBeUndefined()
    expect(el.attributes('aria-disabled')).toBe('true')
  })

  it('ícones dos slots são decorativos', async () => {
    const w = await mountSuspended(UiButton, {
      slots: { default: () => 'Próximo', trailing: () => '→' },
    })
    expect(w.get('.button__icon').attributes('aria-hidden')).toBe('true')
  })
})
