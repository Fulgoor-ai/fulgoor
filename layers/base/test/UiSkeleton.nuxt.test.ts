import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiSkeleton from '../app/components/ui/Skeleton.vue'

describe('UiSkeleton', () => {
  it('é decorativo e rect por padrão', async () => {
    const w = await mountSuspended(UiSkeleton)
    const el = w.get('.skeleton')
    expect(el.attributes('aria-hidden')).toBe('true')
    expect(el.classes()).toContain('skeleton--rect')
  })

  it.each(['text', 'circle'] as const)('forma %s', async (shape) => {
    const w = await mountSuspended(UiSkeleton, { props: { shape } })
    expect(w.get('.skeleton').classes()).toContain(`skeleton--${shape}`)
  })
})
