import { describe, expect, it } from 'vitest'
import { formatCurrency } from '../app/utils/formatCurrency'

// Intl usa espaço não separável entre "R$" e o valor.
const nbsp = (s: string) => s.replace(/\u00A0/g, ' ')

describe('formatCurrency', () => {
  it('formata centavos em BRL', () => {
    expect(nbsp(formatCurrency(20000))).toBe('R$ 200,00')
  })

  it('usa separador de milhar', () => {
    expect(nbsp(formatCurrency(129990))).toBe('R$ 1.299,90')
  })

  it('rejeita valor não inteiro', () => {
    expect(() => formatCurrency(199.9)).toThrow(TypeError)
  })
})
