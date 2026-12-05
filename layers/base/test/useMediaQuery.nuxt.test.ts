import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { defineComponent, h, nextTick } from 'vue'
import { useMediaQuery } from '../app/composables/useMediaQuery'

function fakeMatchMedia(initial: boolean) {
  const listeners = new Set<(e: { matches: boolean }) => void>()
  const mql = {
    matches: initial,
    addEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.add(fn),
    removeEventListener: (_: string, fn: (e: { matches: boolean }) => void) => listeners.delete(fn),
  }
  vi.spyOn(window, 'matchMedia').mockReturnValue(mql as unknown as MediaQueryList)
  return {
    listeners,
    change: (matches: boolean) => listeners.forEach(fn => fn({ matches })),
  }
}

const Probe = defineComponent({
  setup() {
    const coarse = useMediaQuery('(pointer: coarse)')
    return () => h('span', String(coarse.value))
  },
})

describe('useMediaQuery', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lê o valor no mount e acompanha mudanças', async () => {
    const mq = fakeMatchMedia(true)
    const w = await mountSuspended(Probe)
    expect(w.text()).toBe('true')
    mq.change(false)
    await nextTick()
    expect(w.text()).toBe('false')
  })

  it('remove o listener ao desmontar', async () => {
    const mq = fakeMatchMedia(false)
    const w = await mountSuspended(Probe)
    expect(mq.listeners.size).toBe(1)
    w.unmount()
    expect(mq.listeners.size).toBe(0)
  })
})
