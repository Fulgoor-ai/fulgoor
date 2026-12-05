// Perfumes de exemplo do servidor simulado da conversa (SIMULAÇÃO).
// Quando a MIR-61 trouxer os exemplos do catálogo, estes passam a vir de lá.
import type { Availability, Presentation, ProductSummary, SensoryProfile } from '#catalog/types/product'
import type { ProductComparison } from '#conversation/types/message'

const ready = (dispatchDays = 1, lowStock = false): Availability => ({ state: 'ready', dispatchDays, lowStock })
const onOrder = (min: number, max: number): Availability => ({
  state: 'on_order',
  leadTimeDays: { min, max },
  confirmedUntil: '2026-12-31T23:59:59.000Z',
})

function product(
  slug: string,
  brand: string,
  name: string,
  presentations: Array<Omit<Presentation, 'id'>>,
  image = true,
): ProductSummary {
  const withIds = presentations.map((p, i) => ({ ...p, id: `${slug}-${p.kind}-${p.volumeMl}-${i}` }))
  const order: Availability['state'][] = ['ready', 'on_order', 'interest_list', 'unavailable']
  const best = withIds
    .map(p => p.availability)
    .sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))[0]!
  return {
    id: `prd_${slug}`,
    slug,
    brand,
    name,
    image: image ? { url: '/amostras/frasco.svg', alt: `Frasco de ${name}` } : null,
    fromPriceCents: Math.min(...withIds.map(p => p.priceCents)),
    availability: best,
    presentations: withIds,
  }
}

const decant = (priceCents: number, availability: Availability = ready()) =>
  ({ kind: 'decant', volumeMl: 5, priceCents, availability }) as const
const bottle = (volumeMl: number, priceCents: number, availability: Availability) =>
  ({ kind: 'bottle', volumeMl, priceCents, availability }) as const

export const products = {
  khamrah: product('khamrah', 'Lattafa', 'Khamrah', [decant(3900), bottle(100, 32900, onOrder(12, 20))]),
  asad: product('asad', 'Lattafa', 'Asad', [decant(2900), bottle(100, 22900, ready(2))]),
  hawas: product('hawas-ice', 'Rasasi', 'Hawas Ice', [decant(4500, ready(1, true)), bottle(100, 41900, onOrder(15, 25))]),
  ameer: product(
    'ameer-al-oudh-intense-oud',
    'Lattafa',
    'Ameer Al Oudh Intense Oud Edição Especial de Inverno',
    [decant(3500), bottle(100, 27900, { state: 'interest_list', lotMinimum: 6 })],
    false,
  ),
  amber: product('amber-oud-gold', 'Al Haramain', 'Amber Oud Gold Edition', [
    decant(6900, onOrder(10, 18)),
    bottle(120, 129900, onOrder(15, 25)),
  ]),
  bade: product('badee-al-oud', 'Lattafa', 'Bade\'e Al Oud Sublime', [
    decant(3200, { state: 'unavailable' }),
    bottle(100, 25900, { state: 'unavailable' }),
  ]),
} satisfies Record<string, ProductSummary>

const profiles: Record<string, SensoryProfile> = {
  'khamrah': { sweetness: 0.85, freshness: 0.2, intensity: 0.8, longevity: 0.9 },
  'hawas-ice': { sweetness: 0.3, freshness: 0.95, intensity: 0.55, longevity: 0.6 },
}

export const withProfile = (p: ProductSummary): ProductComparison => ({ ...p, profile: profiles[p.slug]! })
