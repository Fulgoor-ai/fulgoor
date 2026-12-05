// Regra única de disponibilidade (SIMULAÇÃO, MIR-61). A MIR-89 implementa a real
// com a mesma forma de saída. A UI só conhece `Availability`.
import type { Availability } from '#catalog/types/product'
import type { StockAdjustment, StockLot, SupplierOffer } from '#catalog/types/admin'

/** Até esta quantidade em estoque, a UI mostra "últimas unidades". */
export const LOW_STOCK_THRESHOLD = 2

export interface PresentationFacts {
  lots: StockLot[]
  adjustments: StockAdjustment[]
  offers: SupplierOffer[]
  dispatchDays: number
  interestLotMinimum: number | null
}

export const stockOf = (f: Pick<PresentationFacts, 'lots' | 'adjustments'>): number =>
  f.lots.reduce((n, l) => n + l.quantity, 0) + f.adjustments.reduce((n, a) => n + a.delta, 0)

/**
 * 1. Tem estoque → pronta entrega.
 * 2. Senão, há oferta de fornecedor ainda válida → encomenda (a de menor prazo máximo).
 * 3. Senão, aceita lista de interesse → lista de interesse.
 * 4. Senão → indisponível.
 */
export function deriveAvailability(f: PresentationFacts, now = new Date()): Availability {
  const stock = stockOf(f)
  if (stock > 0) return { state: 'ready', dispatchDays: f.dispatchDays, lowStock: stock <= LOW_STOCK_THRESHOLD }

  const valid = f.offers
    .filter(o => new Date(o.validUntil) > now)
    .sort((a, b) => a.leadTimeDays.max - b.leadTimeDays.max)[0]
  if (valid) return { state: 'on_order', leadTimeDays: valid.leadTimeDays, confirmedUntil: valid.validUntil }

  if (f.interestLotMinimum) return { state: 'interest_list', lotMinimum: f.interestLotMinimum }
  return { state: 'unavailable' }
}

const order = ['ready', 'on_order', 'interest_list', 'unavailable'] as const

/** O melhor estado entre as apresentações (o que o card mostra). */
export function bestAvailability(list: Availability[]): Availability {
  return [...list].sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state))[0]!
}
