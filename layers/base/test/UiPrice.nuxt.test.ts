import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiPrice from '../app/components/ui/Price.vue'

// Intl usa espaço não separável entre "R$" e o valor.
const nbsp = (s: string) => s.replace(/\u00A0/g, ' ')

describe('UiPrice', () => {
  it('formata centavos em BRL', async () => {
    const w = await mountSuspended(UiPrice, { props: { cents: 20000 } })
    const el = w.get('data')
    expect(nbsp(el.text())).toBe('R$ 200,00')
    expect(el.attributes('value')).toBe('20000')
    expect(el.classes()).toContain('price--md')
  })

  it('tamanho lg e separador de milhar', async () => {
    const w = await mountSuspended(UiPrice, { props: { cents: 129990, size: 'lg' } })
    expect(nbsp(w.text())).toBe('R$ 1.299,90')
    expect(w.get('data').classes()).toContain('price--lg')
  })

  it('não aceita valor fracionado: não renderiza e reporta erro', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = await mountSuspended(UiPrice, { props: { cents: 199.9 } })
    expect(w.find('data').exists()).toBe(false)
    expect(error).toHaveBeenCalledWith(expect.stringContaining('[UiPrice]'))
    error.mockRestore()
  })
})
