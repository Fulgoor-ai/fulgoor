// Perfumes dos cenários do servidor simulado da conversa (SIMULAÇÃO).
// Vêm dos exemplos do contrato do catálogo (MIR-61), uma fonte só.
import { exampleProducts } from '#catalog/examples/products'
import type { Product, ProductSummary } from '#catalog/types/product'
import type { ProductComparison } from '#conversation/types/message'

const bestOrder = ['ready', 'on_order', 'interest_list', 'unavailable']

export function toSummary(p: Product): ProductSummary {
  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand,
    name: p.name,
    image: p.images[0] ?? null,
    fromPriceCents: Math.min(...p.presentations.map(x => x.priceCents)),
    availability: [...p.presentations.map(x => x.availability)].sort((a, b) => bestOrder.indexOf(a.state) - bestOrder.indexOf(b.state))[0]!,
    presentations: p.presentations,
  }
}

const bySlug = (slug: string): Product => exampleProducts.find(p => p.slug === slug)!

export const products = {
  khamrah: toSummary(bySlug('khamrah')),
  asad: toSummary(bySlug('asad')),
  hawas: toSummary(bySlug('hawas-ice')),
  ameer: toSummary(bySlug('ameer-al-oudh-intense-oud-edicao-inverno')),
  amber: toSummary(bySlug('amber-oud-gold')),
  bade: toSummary(bySlug('badee-al-oud')),
}

export const withProfile = (p: ProductSummary): ProductComparison => ({
  ...p,
  profile: exampleProducts.find(x => x.id === p.id)!.profile,
})
