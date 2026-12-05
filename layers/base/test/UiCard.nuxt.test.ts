import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiCard from '../app/components/ui/Card.vue'

describe('UiCard', () => {
  it('usa o elemento semântico pedido', async () => {
    const w = await mountSuspended(UiCard, { props: { as: 'article' }, slots: { default: () => 'x' } })
    expect(w.element.tagName).toBe('ARTICLE')
  })

  it('aplica superfície e padding como modificadores', async () => {
    const w = await mountSuspended(UiCard, { props: { surface: 'raised', padding: 'lg' } })
    expect(w.classes()).toEqual(expect.arrayContaining(['card--raised', 'card--pad-lg']))
  })

  it('padrão é vidro, para uso dentro da conversa', async () => {
    const w = await mountSuspended(UiCard)
    expect(w.classes()).toContain('card--glass')
  })
})
