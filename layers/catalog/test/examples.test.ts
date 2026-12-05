import { describe, expect, it } from 'vitest'
import { availabilitySchema, productSchema, productSummarySchema } from '#catalog/schemas/product'
import { exampleParticipation, exampleProducts } from '#catalog/examples/products'
import { toSummary } from '../../conversation/server/scenarios/products'

describe('exemplos do catálogo', () => {
  it('todos passam no schema de Product e no de ProductSummary', () => {
    for (const p of exampleProducts) {
      expect(productSchema.safeParse(p).success, p.slug).toBe(true)
      expect(productSummarySchema.safeParse(toSummary(p)).success, p.slug).toBe(true)
    }
  })

  it('são 4 de pronta entrega e 4 extras', () => {
    const ready = exampleProducts.filter(p => p.presentations.some(x => x.availability.state === 'ready'))
    expect(ready.map(p => p.slug)).toEqual(['khamrah', 'asad', 'hawas-ice', 'yara'])
    expect(exampleProducts).toHaveLength(8)
    expect(Object.values(exampleParticipation).filter(v => v === 'b_only')).toHaveLength(4)
  })

  it('cobre os casos de borda das telas', () => {
    const all = exampleProducts
    expect(all.some(p => p.name.length >= 40)).toBe(true)
    expect(all.some(p => p.presentations.some(x => x.priceCents > 100_000))).toBe(true)
    expect(all.some(p => p.images.length === 0)).toBe(true)
    expect(all.some(p => p.accords.length === 0)).toBe(true)
    const khamrah = all.find(p => p.slug === 'khamrah')!
    expect(khamrah.presentations.map(x => [x.volumeMl, x.availability.state])).toEqual([[5, 'ready'], [100, 'on_order']])
    const states = new Set(all.flatMap(p => p.presentations.map(x => x.availability.state)))
    expect(states).toEqual(new Set(['ready', 'on_order', 'interest_list', 'unavailable']))
  })

  it('preço sempre em centavos inteiros e id de apresentação único', () => {
    const ids = exampleProducts.flatMap(p => p.presentations.map(x => x.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of exampleProducts) for (const x of p.presentations) expect(Number.isInteger(x.priceCents)).toBe(true)
  })
})

describe('availability', () => {
  it('state desconhecido falha', () => {
    expect(availabilitySchema.safeParse({ state: 'soon' }).success).toBe(false)
  })

  it.each([
    ['ready com campo de on_order', { state: 'ready', dispatchDays: 1, lowStock: false, leadTimeDays: { min: 1, max: 2 } }],
    ['unavailable com dispatchDays', { state: 'unavailable', dispatchDays: 1 }],
    ['on_order sem confirmedUntil', { state: 'on_order', leadTimeDays: { min: 1, max: 2 } }],
    ['on_order com min > max', { state: 'on_order', leadTimeDays: { min: 9, max: 2 }, confirmedUntil: '2027-01-01T00:00:00.000Z' }],
    ['interest_list sem lotMinimum', { state: 'interest_list' }],
    ['ready com dias fracionados', { state: 'ready', dispatchDays: 1.5, lowStock: false }],
  ])('%s falha', (_, value) => {
    expect(availabilitySchema.safeParse(value).success).toBe(false)
  })

  it('formas válidas passam', () => {
    for (const v of [
      { state: 'ready', dispatchDays: 1, lowStock: true },
      { state: 'on_order', leadTimeDays: { min: 10, max: 18 }, confirmedUntil: '2027-01-01T00:00:00.000Z' },
      { state: 'interest_list', lotMinimum: 6 },
      { state: 'unavailable' },
    ]) expect(availabilitySchema.safeParse(v).success).toBe(true)
  })

  it('preço fracionado não passa no Product', () => {
    const p = structuredClone(exampleProducts[0]!)
    p.presentations[0]!.priceCents = 39.5
    expect(productSchema.safeParse(p).success).toBe(false)
  })
})
