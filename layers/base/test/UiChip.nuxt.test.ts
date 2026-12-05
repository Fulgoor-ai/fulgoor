import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiChip from '../app/components/ui/Chip.vue'

describe('UiChip', () => {
  it('chip de resposta rápida não expõe estado (sem aria-pressed)', async () => {
    const w = await mountSuspended(UiChip, { slots: { default: () => 'Para usar à noite' } })
    const el = w.get('button')
    expect(el.attributes('type')).toBe('button')
    expect(el.attributes('aria-pressed')).toBeUndefined()
  })

  it('chip toggle expõe aria-pressed', async () => {
    const off = await mountSuspended(UiChip, { props: { selected: false } })
    expect(off.get('button').attributes('aria-pressed')).toBe('false')

    const on = await mountSuspended(UiChip, { props: { selected: true } })
    expect(on.get('button').attributes('aria-pressed')).toBe('true')
  })

  it('selecionado não depende só de cor: mostra ícone de check', async () => {
    const w = await mountSuspended(UiChip, { props: { selected: true } })
    expect(w.find('.chip__check').exists()).toBe(true)
  })

  it('vira link com `to`', async () => {
    const w = await mountSuspended(UiChip, { props: { to: '/perfume/x' } })
    expect(w.get('a').attributes('href')).toBe('/perfume/x')
  })
})
