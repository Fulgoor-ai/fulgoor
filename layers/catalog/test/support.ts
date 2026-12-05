// Catálogo simulado atrás de um `fetch` falso: as mesmas rotas do contrato, sem Nitro.
import { createApp, createRouter, toWebHandler } from 'h3'
import { createCatalogHandlers } from '../server/mock/handlers'
import { MockCatalog } from '../server/mock/catalog'

// Respostas de teste são lidas por caminho; o contrato é validado nos schemas.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Json = any

export function createCatalogServer(now = () => new Date('2027-01-10T12:00:00.000Z')) {
  let n = 0
  const catalog = new MockCatalog({ now, id: p => `${p}_${++n}` })
  const h = createCatalogHandlers(catalog)
  const router = createRouter()
    .get('/api/catalog/products', h.listProducts)
    .get('/api/catalog/products/:slug', h.getProduct)
    .post('/api/catalog/presentations/:id/interest', h.signUpInterest)
    .get('/api/admin/products', h.adminList)
    .post('/api/admin/products', h.adminCreate)
    .get('/api/admin/products/:id', h.adminGet)
    .patch('/api/admin/products/:id', h.adminUpdate)
    .post('/api/admin/products/:id/publish', h.adminPublish)
    .post('/api/admin/products/:id/deactivate', h.adminDeactivate)
    .post('/api/admin/presentations/:id/lots', h.addLot)
    .post('/api/admin/presentations/:id/adjustments', h.addAdjustment)
    .post('/api/admin/presentations/:id/supplier-offers', h.addSupplierOffer)
    .get('/api/admin/presentations/:id/stock-history', h.stockHistory)
    .get('/api/admin/presentations/:id/interest', h.interestList)
  const handler = toWebHandler(createApp().use(router))

  const call = async (method: string, path: string, body?: unknown) => {
    const res = await handler(new Request(new URL(path, 'http://localhost'), {
      method,
      headers: { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    }))
    return { status: res.status, body: await res.json().catch(() => null) as Json }
  }
  return { catalog, call }
}

export const validInput = (overrides: Record<string, unknown> = {}) => ({
  slug: 'novo-perfume',
  brand: 'Marca',
  name: 'Novo Perfume',
  version: null,
  description: 'Texto próprio.',
  notes: { top: ['Limão'], heart: ['Jasmim'], base: ['Almíscar'] },
  profile: { sweetness: 0.5, freshness: 0.5, intensity: 0.5, longevity: 0.5 },
  accords: ['fresh'],
  occasions: ['day'],
  sourceUrl: null,
  images: [],
  abParticipation: 'both',
  presentations: [{ kind: 'decant', volumeMl: 5, priceCents: 3000, dispatchDays: 2, interestLotMinimum: null }],
  ...overrides,
})
