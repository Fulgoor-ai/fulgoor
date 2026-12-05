import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { Availability } from '#catalog/types/product'
import Availability_ from '../app/components/Availability.vue'

const show = async (availability: Availability, variant: 'compact' | 'detail' = 'detail') =>
  (await mountSuspended(Availability_, { props: { availability, variant } })).text()

describe('CatalogAvailability', () => {
  it('ready: pronta entrega com prazo de envio', async () => {
    expect(await show({ state: 'ready', dispatchDays: 2, lowStock: false })).toBe('Pronta entrega · envio em até 2 dias úteis')
    expect(await show({ state: 'ready', dispatchDays: 1, lowStock: false })).toBe('Pronta entrega · envio em até 1 dia útil')
  })

  it('ready com lowStock acrescenta "Últimas unidades"', async () => {
    expect(await show({ state: 'ready', dispatchDays: 1, lowStock: true })).toContain('Últimas unidades')
    expect(await show({ state: 'ready', dispatchDays: 1, lowStock: true }, 'compact')).toBe('Pronta entrega · Últimas unidades')
  })

  it('on_order: prazo em faixa, lido inteiro', async () => {
    expect(await show({ state: 'on_order', leadTimeDays: { min: 12, max: 18 }, confirmedUntil: '2026-12-30T00:00:00.000Z' }))
      .toBe('Sob encomenda · chega em 12 a 18 dias')
    expect(await show({ state: 'on_order', leadTimeDays: { min: 7, max: 7 }, confirmedUntil: '2026-12-30T00:00:00.000Z' }))
      .toBe('Sob encomenda · chega em 7 dias')
  })

  it('interest_list e unavailable', async () => {
    expect(await show({ state: 'interest_list', lotMinimum: 6 })).toBe('Lista de interesse · sem cobrança')
    expect(await show({ state: 'unavailable' })).toBe('Indisponível')
  })

  it('painel: lista de interesse com a contagem "7 de 20"', async () => {
    const w = await mountSuspended(Availability_, { props: { availability: { state: 'interest_list', lotMinimum: 20 }, variant: 'detail', signups: 7 } })
    expect(w.text()).toBe('Lista de interesse · 7 de 20')
  })

  it('o estado vem por texto; o ícone é decorativo', async () => {
    const w = await mountSuspended(Availability_, { props: { availability: { state: 'unavailable' } } })
    expect(w.find('[aria-hidden="true"]').exists()).toBe(true)
    expect(w.attributes('data-state')).toBe('unavailable')
  })
})
