import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiAvatar from '../app/components/ui/Avatar.vue'

describe('UiAvatar', () => {
  it('assistente md é decorativo por padrão', async () => {
    const w = await mountSuspended(UiAvatar)
    const el = w.get('.avatar')
    expect(el.classes()).toEqual(expect.arrayContaining(['avatar--assistant', 'avatar--md']))
    expect(el.attributes('aria-hidden')).toBe('true')
  })

  it('com label é anunciado como imagem', async () => {
    const w = await mountSuspended(UiAvatar, { props: { size: 'sm', label: 'Fulgoor' } })
    const el = w.get('.avatar')
    expect(el.classes()).toContain('avatar--sm')
    expect(el.attributes('role')).toBe('img')
    expect(el.attributes('aria-label')).toBe('Fulgoor')
  })
})
