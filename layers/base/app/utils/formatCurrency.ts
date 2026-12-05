const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/**
 * Formata valor em centavos como BRL ("R$ 200,00").
 * Preços trafegam em centavos (inteiro) para evitar erro de ponto flutuante.
 */
export function formatCurrency(cents: number): string {
  if (!Number.isInteger(cents)) {
    throw new TypeError(`formatCurrency espera centavos inteiros, recebeu ${cents}`)
  }
  return brl.format(cents / 100)
}
