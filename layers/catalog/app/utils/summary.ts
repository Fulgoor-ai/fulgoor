// Resumo de um perfume (o que card e kit mostram) a partir do detalhe.
// Mesma regra da simulação do servidor: menor preço e melhor disponibilidade.
import type { Product, ProductSummary } from '#catalog/types/product'

const bestFirst = ['ready', 'on_order', 'interest_list', 'unavailable'] as const

export function toProductSummary(product: Product): ProductSummary {
  const availability = [...product.presentations]
    .map(p => p.availability)
    .sort((a, b) => bestFirst.indexOf(a.state) - bestFirst.indexOf(b.state))[0]!
  return {
    id: product.id,
    slug: product.slug,
    brand: product.brand,
    name: product.name,
    image: product.images[0] ?? null,
    fromPriceCents: Math.min(...product.presentations.map(p => p.priceCents)),
    availability,
    presentations: product.presentations,
  }
}
