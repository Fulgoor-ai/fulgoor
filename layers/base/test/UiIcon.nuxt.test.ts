import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiIcon from '../app/components/ui/Icon.vue'

describe('UiIcon', () => {
  it('é decorativo por padrão', async () => {
    const w = await mountSuspended(UiIcon, { props: { name: 'lucide:arrow-right' } })
    const el = w.get('.icon')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.attributes('role')).toBeUndefined()
  })

  it('com label vira imagem com nome acessível', async () => {
    const w = await mountSuspended(UiIcon, { props: { name: 'lucide:check', label: 'Disponível' } })
    const el = w.get('.icon')
    expect(el.attributes('role')).toBe('img')
    expect(el.attributes('aria-label')).toBe('Disponível')
    expect(el.attributes('aria-hidden')).toBeUndefined()
  })
})
