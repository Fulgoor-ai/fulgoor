// Preço digitado em reais ⇄ centavos (MIR-87). Só conversão de entrada; quem valida é a API.

/** "1.299,90" → 129990 · "39" → 3900 · "39,5" → 3950 · inválido → null. */
export function parseBRL(input: string): number | null {
  let text = input.replace(/R\$/gi, '').replace(/\s/g, '')
  if (!text) return null
  if (text.includes(',')) {
    text = text.replaceAll('.', '').replace(',', '.')
  }
  else if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
    text = text.replaceAll('.', '') // "1.299" = mil duzentos e noventa e nove
  }
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null
  return Math.round(Number(text) * 100)
}

/** 129990 → "1.299,90" (sem o R$, para o campo de edição). */
export function formatBRLInput(cents: number): string {
  return new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(cents / 100)
}
