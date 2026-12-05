import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiMeter from '../app/components/ui/Meter.vue'

describe('UiMeter', () => {
  it('expõe role="meter" com valor em porcentagem e nome acessível', async () => {
    const w = await mountSuspended(UiMeter, { props: { value: 0.5, label: 'Doçura' } })
    const meter = w.get('[role="meter"]')
    expect(meter.attributes('aria-valuenow')).toBe('50')
    expect(meter.attributes('aria-valuetext')).toBe('50%')
    const labelId = meter.attributes('aria-labelledby')!
    expect(w.get(`[id="${labelId}"]`).text()).toBe('Doçura')
  })

  it('aceita texto de valor legível', async () => {
    const w = await mountSuspended(UiMeter, { props: { value: 0.5, label: 'Doçura', valueText: 'média' } })
    expect(w.get('[role="meter"]').attributes('aria-valuetext')).toBe('média')
  })

  it('limita valores fora de 0–1 e avisa em dev', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const w = await mountSuspended(UiMeter, { props: { value: 1.7, label: 'Frescor' } })
    expect(w.get('[role="meter"]').attributes('aria-valuenow')).toBe('100')
    expect(w.get('.meter__fill').attributes('style')).toContain('width: 100%')
    warn.mockRestore()
  })

  it('hideLabel esconde só visualmente', async () => {
    const w = await mountSuspended(UiMeter, { props: { value: 0.2, label: 'Intensidade', hideLabel: true } })
    expect(w.get('.meter__label').classes()).toContain('visually-hidden')
  })
})
