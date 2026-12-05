// Handlers h3 do catálogo simulado (SIMULAÇÃO, MIR-61). Imports explícitos de h3
// para testar sem o Nitro. As rotas em `server/api/` só reexportam daqui.
import { defineEventHandler, getQuery, getRouterParam, readBody, setResponseStatus, type H3Event } from 'h3'
import type { ZodType } from 'zod'
import {
  interestSignupInputSchema,
  productInputSchema,
  productPatchSchema,
  stockAdjustmentInputSchema,
  stockLotInputSchema,
  supplierOfferInputSchema,
} from '#catalog/schemas/admin'
import type { CatalogError } from '#catalog/types/admin'
import { CatalogHttpError, MockCatalog, type Variant } from './catalog'

/** Variante do visitante. Na simulação vem de `?variant=`; o padrão é B (vê tudo). A MIR-95 atribui a real. */
const variantOf = (event: H3Event): Variant => (getQuery(event).variant === 'A' ? 'A' : 'B')

async function parseBody<T>(event: H3Event, schema: ZodType<T>): Promise<T> {
  let raw: unknown
  try {
    raw = await readBody(event)
  }
  catch {
    throw new CatalogHttpError('validation_error', 400, 'Não entendi o envio. Tente de novo.')
  }
  const parsed = schema.safeParse(raw ?? {})
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const where = issue?.path.length ? `${issue.path.join('.')}: ` : ''
    throw new CatalogHttpError('validation_error', 400, `${where}${issue?.message ?? 'Dados inválidos.'}`)
  }
  return parsed.data
}

const param = (event: H3Event, name: string): string => {
  const value = getRouterParam(event, name)
  if (!value) throw new CatalogHttpError('not_found', 404, 'Não encontrado.')
  return value
}

export function createCatalogHandlers(catalog: MockCatalog) {
  /** Roda a ação e converte `CatalogHttpError` no corpo `{ code, message }` do contrato. */
  const handle = <T>(run: (event: H3Event) => T | Promise<T>, okStatus = 200) =>
    defineEventHandler(async (event) => {
      try {
        const result = await run(event)
        setResponseStatus(event, okStatus)
        return result
      }
      catch (err) {
        if (err instanceof CatalogHttpError) {
          setResponseStatus(event, err.status)
          return { code: err.code, message: err.message } satisfies CatalogError
        }
        throw err
      }
    })

  return {
    // públicas
    listProducts: handle(event => ({ items: catalog.listPublic(variantOf(event)) })),
    getProduct: handle(event => catalog.getPublic(param(event, 'slug'), variantOf(event))),
    signUpInterest: handle(async event =>
      catalog.signUpInterest(param(event, 'id'), await parseBody(event, interestSignupInputSchema), variantOf(event)), 201),

    // painel
    adminList: handle(() => ({ items: catalog.listAdmin() })),
    adminGet: handle(event => catalog.getAdmin(param(event, 'id'))),
    adminCreate: handle(async event => catalog.create(await parseBody(event, productInputSchema)), 201),
    adminUpdate: handle(async event => catalog.update(param(event, 'id'), await parseBody(event, productPatchSchema))),
    adminPublish: handle(event => catalog.publish(param(event, 'id'))),
    adminDeactivate: handle(event => catalog.deactivate(param(event, 'id'))),
    addLot: handle(async event => catalog.addLot(param(event, 'id'), await parseBody(event, stockLotInputSchema)), 201),
    addAdjustment: handle(async event =>
      catalog.addAdjustment(param(event, 'id'), await parseBody(event, stockAdjustmentInputSchema)), 201),
    addSupplierOffer: handle(async event =>
      catalog.addSupplierOffer(param(event, 'id'), await parseBody(event, supplierOfferInputSchema)), 201),
    stockHistory: handle(event => ({ items: catalog.stockHistory(param(event, 'id')) })),
    interestList: handle(event => ({ items: catalog.interestList(param(event, 'id')) })),
  }
}

let shared: { catalog: MockCatalog, handlers: ReturnType<typeof createCatalogHandlers> } | undefined

/** Instância única do isolate, usada pelas rotas. */
export function mockCatalogHandlers() {
  shared ??= (() => {
    const catalog = new MockCatalog()
    return { catalog, handlers: createCatalogHandlers(catalog) }
  })()
  return shared.handlers
}
