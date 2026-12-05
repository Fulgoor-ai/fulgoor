// Quais perfumes entram na comparação (docs/PRODUCT-DECISIONS.md): os do último carrossel.
import type { ProductSummary } from '#catalog/types/product'
import type { Message } from '#conversation/types/message'

export const COMPARE_MIN = 2
export const COMPARE_MAX = 3

export function lastCarouselProducts(messages: readonly Message[]): ProductSummary[] {
  for (const message of [...messages].reverse()) {
    for (const part of [...message.parts].reverse()) {
      if (part.type === 'product-carousel') return part.products
    }
  }
  return []
}

const list = new Intl.ListFormat('pt-BR', { style: 'long', type: 'conjunction' })

export const compareMessage = (products: readonly ProductSummary[]) =>
  `Comparar ${list.format(products.map(p => p.name))}`
