import { describe, expect, it } from 'vitest'
import { catalogErrorSchema } from '#catalog/schemas/errors'
import { productListSchema, productSchema } from '#catalog/schemas/product'
import { adminProductSchema, stockHistoryEntrySchema } from '#catalog/schemas/admin'
import { createCatalogServer, validInput } from './support'

describe('rotas públicas', () => {
  it('lista os 8 perfumes na variante B e só os 4 de pronta entrega na A', async () => {
    const { call } = createCatalogServer()
    const b = await call('GET', '/api/catalog/products')
    expect(b.status).toBe(200)
    expect(productListSchema.safeParse(b.body).success).toBe(true)
    expect(b.body.items).toHaveLength(8)

    const a = await call('GET', '/api/catalog/products?variant=A')
    expect(a.body.items.map((p: { slug: string }) => p.slug)).toEqual(['khamrah', 'asad', 'hawas-ice', 'yara'])
  })

  it('variante A não vê apresentações de encomenda do mesmo perfume', async () => {
    const { call } = createCatalogServer()
    const { body } = await call('GET', '/api/catalog/products/khamrah?variant=A')
    expect(body.presentations.map((p: { volumeMl: number }) => p.volumeMl)).toEqual([5])
    const full = await call('GET', '/api/catalog/products/khamrah')
    expect(full.body.presentations.map((p: { volumeMl: number }) => p.volumeMl)).toEqual([5, 100])
  })

  it('card traz o menor preço e o melhor estado', async () => {
    const { call } = createCatalogServer()
    const { body } = await call('GET', '/api/catalog/products')
    const khamrah = body.items.find((p: { slug: string }) => p.slug === 'khamrah')
    expect(khamrah.fromPriceCents).toBe(3900)
    expect(khamrah.availability.state).toBe('ready')
  })

  it('detalhe devolve Product válido, sem quantidade de estoque', async () => {
    const { call } = createCatalogServer()
    const { status, body } = await call('GET', '/api/catalog/products/hawas-ice')
    expect(status).toBe(200)
    expect(productSchema.safeParse(body).success).toBe(true)
    expect(JSON.stringify(body)).not.toMatch(/stockQuantity|quantity|unitCost/)
    expect(body.presentations[0].availability).toEqual({ state: 'ready', dispatchDays: 1, lowStock: true })
  })

  it('404 com code not_found; produto fora da variante responde igual a inexistente', async () => {
    const { call } = createCatalogServer()
    const missing = await call('GET', '/api/catalog/products/nao-existe')
    const hidden = await call('GET', '/api/catalog/products/amber-oud-gold?variant=A')
    for (const r of [missing, hidden]) {
      expect(r.status).toBe(404)
      expect(r.body).toEqual({ code: 'not_found', message: 'Perfume não encontrado.' })
    }
  })

  it('inscrição na lista de interesse exige consentimento e só vale para interest_list', async () => {
    const { call } = createCatalogServer()
    const noConsent = await call('POST', '/api/catalog/presentations/pre_ameer_decant_5/interest', { contact: 'a@b.com', consent: false })
    expect(noConsent.status).toBe(400)
    expect(noConsent.body.code).toBe('validation_error')

    const ok = await call('POST', '/api/catalog/presentations/pre_ameer_decant_5/interest', { contact: 'a@b.com', consent: true })
    expect(ok.status).toBe(201)

    const notInterest = await call('POST', '/api/catalog/presentations/pre_asad_decant_5/interest', { contact: 'a@b.com', consent: true })
    expect(notInterest.status).toBe(400)

    const hiddenForA = await call('POST', '/api/catalog/presentations/pre_ameer_decant_5/interest?variant=A', { contact: 'a@b.com', consent: true })
    expect(hiddenForA.status).toBe(404)
  })
})

/** Relógio que anda 1 s a cada leitura: cada escrita ganha um `updatedAt` novo. */
function ticking() {
  let t = 0
  return () => new Date(Date.UTC(2027, 0, 10, 12, 0, t++))
}

describe('painel: perfumes', () => {
  it('lista com quantidade de estoque e disponibilidade calculada', async () => {
    const { call } = createCatalogServer()
    const { body } = await call('GET', '/api/admin/products')
    expect(body.items).toHaveLength(8)
    for (const p of body.items) expect(adminProductSchema.safeParse(p).success, p.slug).toBe(true)
    const hawas = body.items.find((p: { slug: string }) => p.slug === 'hawas-ice')
    expect(hawas.presentations[0].stockQuantity).toBe(2)
  })

  it('cria rascunho, não aparece no público, publica e aparece', async () => {
    const { call } = createCatalogServer()
    const created = await call('POST', '/api/admin/products', validInput())
    expect(created.status).toBe(201)
    expect(created.body.status).toBe('draft')
    expect((await call('GET', '/api/catalog/products/novo-perfume')).status).toBe(404)

    const published = await call('POST', `/api/admin/products/${created.body.id}/publish`)
    expect(published.body.status).toBe('published')
    expect((await call('GET', '/api/catalog/products/novo-perfume')).status).toBe(200)
  })

  it('desativar tira do público', async () => {
    const { call } = createCatalogServer()
    const { body } = await call('GET', '/api/admin/products')
    const asad = body.items.find((p: { slug: string }) => p.slug === 'asad')
    await call('POST', `/api/admin/products/${asad.id}/deactivate`)
    expect((await call('GET', '/api/catalog/products/asad')).status).toBe(404)
    expect((await call('GET', '/api/catalog/products')).body.items.map((p: { slug: string }) => p.slug)).not.toContain('asad')
  })

  it('publicar sem descrição falha com validation_error', async () => {
    const { call } = createCatalogServer()
    const created = await call('POST', '/api/admin/products', validInput({ description: '  ' }))
    const res = await call('POST', `/api/admin/products/${created.body.id}/publish`)
    expect(res.status).toBe(400)
    expect(res.body).toEqual({ code: 'validation_error', message: 'Escreva a descrição antes de publicar.' })
  })

  it.each([
    ['sem nome', { name: '' }, 'name'],
    ['slug inválido', { slug: 'Slug Ruim' }, 'slug'],
    ['preço fracionado', { presentations: [{ kind: 'decant', volumeMl: 5, priceCents: 30.5, dispatchDays: 2, interestLotMinimum: null }] }, 'presentations'],
    ['sem apresentação', { presentations: [] }, 'presentations'],
    ['URL inválida', { sourceUrl: 'xyz' }, 'sourceUrl'],
  ])('corpo inválido (%s) responde 400 com validation_error em português', async (_, override, field) => {
    const { call } = createCatalogServer()
    const res = await call('POST', '/api/admin/products', validInput(override))
    expect(res.status).toBe(400)
    expect(catalogErrorSchema.safeParse(res.body).success).toBe(true)
    expect(res.body.code).toBe('validation_error')
    expect(res.body.message.startsWith(field)).toBe(true)
  })

  it('slug repetido responde slug_taken', async () => {
    const { call } = createCatalogServer()
    const res = await call('POST', '/api/admin/products', validInput({ slug: 'khamrah' }))
    expect(res.status).toBe(409)
    expect(res.body.code).toBe('slug_taken')
  })

  it('PATCH com updatedAt desatualizado responde stale_write', async () => {
    const { call } = createCatalogServer(ticking())
    const created = await call('POST', '/api/admin/products', validInput())
    const ok = await call('PATCH', `/api/admin/products/${created.body.id}`, { name: 'Outro nome', expectedUpdatedAt: created.body.updatedAt })
    expect(ok.status).toBe(200)
    expect(ok.body.name).toBe('Outro nome')
    const stale = await call('PATCH', `/api/admin/products/${created.body.id}`, { name: 'De novo', expectedUpdatedAt: created.body.updatedAt })
    expect(stale.status).toBe(409)
    expect(stale.body.code).toBe('stale_write')
  })

  it('id inexistente responde not_found', async () => {
    const { call } = createCatalogServer()
    expect((await call('GET', '/api/admin/products/nao-existe')).body.code).toBe('not_found')
    expect((await call('POST', '/api/admin/presentations/nao-existe/lots', { quantity: 1, receivedAt: '2027-01-01T00:00:00.000Z', unitCostCents: 100 })).status).toBe(404)
  })
})

describe('painel: estoque e disponibilidade', () => {
  const lot = { quantity: 5, receivedAt: '2027-01-09T10:00:00.000Z', unitCostCents: 1800 }

  it('receber lote leva interest_list/unavailable para pronta entrega', async () => {
    const { call } = createCatalogServer()
    expect((await call('GET', '/api/catalog/products/badee-al-oud')).body.presentations[0].availability.state).toBe('unavailable')
    await call('POST', '/api/admin/presentations/pre_badee_decant_5/lots', lot)
    const after = (await call('GET', '/api/catalog/products/badee-al-oud')).body.presentations[0].availability
    expect(after).toEqual({ state: 'ready', dispatchDays: 2, lowStock: false })
  })

  it('ajuste que zera o estoque tira a pronta entrega; negativo responde insufficient_stock', async () => {
    const { call } = createCatalogServer()
    const down = await call('POST', '/api/admin/presentations/pre_hawas-ice_decant_5/adjustments', { delta: -2, reason: 'Quebra' })
    expect(down.status).toBe(201)
    expect(down.body.author).toBe('operador')
    expect((await call('GET', '/api/catalog/products/hawas-ice')).body.presentations[0].availability.state).toBe('unavailable')

    const tooMuch = await call('POST', '/api/admin/presentations/pre_hawas-ice_decant_5/adjustments', { delta: -1, reason: 'Erro' })
    expect(tooMuch.status).toBe(409)
    expect(tooMuch.body.code).toBe('insufficient_stock')
  })

  it('ajuste exige motivo e não aceita zero', async () => {
    const { call } = createCatalogServer()
    expect((await call('POST', '/api/admin/presentations/pre_asad_decant_5/adjustments', { delta: -1, reason: '' })).status).toBe(400)
    expect((await call('POST', '/api/admin/presentations/pre_asad_decant_5/adjustments', { delta: 0, reason: 'x' })).status).toBe(400)
  })

  it('estoque baixo marca lowStock sem expor a quantidade', async () => {
    const { call } = createCatalogServer()
    await call('POST', '/api/admin/presentations/pre_asad_decant_5/adjustments', { delta: -10, reason: 'Venda' })
    const a = (await call('GET', '/api/catalog/products/asad')).body.presentations[0].availability
    expect(a).toEqual({ state: 'ready', dispatchDays: 1, lowStock: true })
  })

  it('oferta de fornecedor válida vira on_order; vencida volta para lista de interesse', async () => {
    const { call } = createCatalogServer()
    const offer = { supplier: 'Atacado', costCents: 2000, priceCents: 3200, leadTimeDays: { min: 7, max: 12 }, confirmedAt: '2027-01-09T00:00:00.000Z' }
    await call('POST', '/api/admin/presentations/pre_ameer_decant_5/supplier-offers', { ...offer, validUntil: '2027-02-01T00:00:00.000Z' })
    expect((await call('GET', '/api/catalog/products/ameer-al-oudh-intense-oud-edicao-inverno')).body.presentations[0].availability)
      .toEqual({ state: 'on_order', leadTimeDays: { min: 7, max: 12 }, confirmedUntil: '2027-02-01T00:00:00.000Z' })

    const expired = createCatalogServer()
    await expired.call('POST', '/api/admin/presentations/pre_ameer_decant_5/supplier-offers', { ...offer, validUntil: '2027-01-01T00:00:00.000Z' })
    expect((await expired.call('GET', '/api/catalog/products/ameer-al-oudh-intense-oud-edicao-inverno')).body.presentations[0].availability.state).toBe('interest_list')
  })

  it('oferta com prazo mínimo maior que o máximo é recusada', async () => {
    const { call } = createCatalogServer()
    const res = await call('POST', '/api/admin/presentations/pre_ameer_decant_5/supplier-offers', {
      supplier: 'X', costCents: 1, priceCents: 2, leadTimeDays: { min: 9, max: 2 }, confirmedAt: '2027-01-09T00:00:00.000Z', validUntil: '2027-02-01T00:00:00.000Z',
    })
    expect(res.status).toBe(400)
  })

  it('histórico junta lotes e ajustes, do mais novo ao mais antigo', async () => {
    const { call } = createCatalogServer()
    await call('POST', '/api/admin/presentations/pre_yara_decant_5/lots', lot)
    await call('POST', '/api/admin/presentations/pre_yara_decant_5/adjustments', { delta: -1, reason: 'Amostra' })
    const { body } = await call('GET', '/api/admin/presentations/pre_yara_decant_5/stock-history')
    for (const e of body.items) expect(stockHistoryEntrySchema.safeParse(e).success).toBe(true)
    expect(body.items.map((e: { type: string }) => e.type).sort()).toEqual(['adjustment', 'lot', 'lot'])
    const dates = body.items.map((e: { receivedAt?: string, createdAt?: string }) => e.receivedAt ?? e.createdAt)
    expect(dates).toEqual([...dates].sort().reverse())
  })

  it('painel lista os interessados da lista de interesse', async () => {
    const { call } = createCatalogServer()
    await call('POST', '/api/catalog/presentations/pre_ameer_decant_5/interest', { contact: 'a@b.com', consent: true })
    const { body } = await call('GET', '/api/admin/presentations/pre_ameer_decant_5/interest')
    expect(body.items).toMatchObject([{ contact: 'a@b.com', consent: true }])
  })
})
