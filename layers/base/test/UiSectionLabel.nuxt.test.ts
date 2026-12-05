import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiSectionLabel from '../app/components/ui/SectionLabel.vue'

describe('UiSectionLabel', () => {
  it('é um h2 por padrão', async () => {
    const w = await mountSuspended(UiSectionLabel, { slots: { default: () => 'Como funciona' } })
    expect(w.get('h2').text()).toBe('Como funciona')
  })

  it('`as` escolhe o nível', async () => {
    const h3 = await mountSuspended(UiSectionLabel, { props: { as: 'h3' }, slots: { default: () => 'Notas' } })
    expect(h3.find('h3').exists()).toBe(true)

    const p = await mountSuspended(UiSectionLabel, { props: { as: 'p' }, slots: { default: () => 'Ocasião' } })
    expect(p.find('p').exists()).toBe(true)
  })
})
