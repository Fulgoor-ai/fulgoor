// Catálogo em memória (SIMULAÇÃO, MIR-61): serve os exemplos nas rotas do contrato.
// O estado vive no isolate e volta ao seed quando ele reinicia. O backend real
// (MIR-84, 86, 89) troca esta classe sem mudar rotas, schemas nem a UI.
import { exampleParticipation, exampleProducts } from '#catalog/examples/products'
import type {
  AbParticipation,
  AdminProduct,
  CatalogErrorCode,
  InterestSignup,
  InterestSignupInput,
  ProductInput,
  ProductPatch,
  ProductStatus,
  StockAdjustmentInput,
  StockHistoryEntry,
  StockLotInput,
  SupplierOffer,
  SupplierOfferInput,
} from '#catalog/types/admin'
import type { Availability, Product, ProductSummary } from '#catalog/types/product'
import { bestAvailability, deriveAvailability, stockOf, type PresentationFacts } from './availability'

export type Variant = 'A' | 'B'

export class CatalogHttpError extends Error {
  constructor(
    readonly code: CatalogErrorCode,
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'CatalogHttpError'
  }
}

const fail = (code: CatalogErrorCode, message: string): never => {
  const status: Record<CatalogErrorCode, number> = {
    not_found: 404,
    validation_error: 400,
    unauthorized: 401,
    forbidden: 403,
    slug_taken: 409,
    stale_write: 409,
    insufficient_stock: 409,
  }
  throw new CatalogHttpError(code, status[code], message)
}

interface PresentationState extends PresentationFacts {
  id: string
  kind: 'decant' | 'bottle'
  volumeMl: number
  priceCents: number
  interest: InterestSignup[]
}

interface ProductState {
  id: string
  status: ProductStatus
  updatedAt: string
  abParticipation: AbParticipation
  data: Omit<ProductInput, 'presentations' | 'abParticipation'>
  presentations: PresentationState[]
}

export interface MockCatalogOptions {
  now?: () => Date
  /** Gerador de ids, previsível nos testes. */
  id?: (prefix: string) => string
}

export class MockCatalog {
  private products = new Map<string, ProductState>()
  private readonly now: () => Date
  private readonly newId: (prefix: string) => string

  constructor(options: MockCatalogOptions = {}) {
    this.now = options.now ?? (() => new Date())
    this.newId = options.id ?? (prefix => `${prefix}_${crypto.randomUUID()}`)
    this.seed()
  }

  /** Reconstrói o estado a partir dos exemplos: cada `Availability` vira estoque, oferta ou lista. */
  private seed() {
    this.products.clear()
    const at = this.now().toISOString()
    for (const p of exampleProducts) {
      const { presentations, id, images, ...rest } = p
      const state: ProductState = {
        id,
        status: 'published',
        updatedAt: at,
        abParticipation: exampleParticipation[id] ?? 'both',
        data: { ...rest, images },
        presentations: presentations.map((pr) => {
          const s: PresentationState = {
            id: pr.id,
            kind: pr.kind,
            volumeMl: pr.volumeMl,
            priceCents: pr.priceCents,
            dispatchDays: 2,
            interestLotMinimum: null,
            lots: [],
            adjustments: [],
            offers: [],
            interest: [],
          }
          const a = pr.availability
          if (a.state === 'ready') {
            s.dispatchDays = a.dispatchDays
            s.lots.push({ id: this.newId('lot'), presentationId: pr.id, quantity: a.lowStock ? 2 : 12, receivedAt: at, unitCostCents: Math.round(pr.priceCents * 0.6) })
          }
          if (a.state === 'on_order') {
            s.offers.push({
              id: this.newId('off'),
              presentationId: pr.id,
              supplier: 'Fornecedor exemplo',
              costCents: Math.round(pr.priceCents * 0.6),
              priceCents: pr.priceCents,
              leadTimeDays: a.leadTimeDays,
              confirmedAt: at,
              validUntil: a.confirmedUntil,
            })
          }
          if (a.state === 'interest_list') s.interestLotMinimum = a.lotMinimum
          return s
        }),
      }
      this.products.set(id, state)
    }
  }

  reset() {
    this.seed()
  }

  // ---------- leitura pública ----------

  private availabilityOf(p: PresentationState): Availability {
    return deriveAvailability(p, this.now())
  }

  /** Variante A só vê pronta entrega. Perfume `b_only` não existe para ela. */
  private visibleFor(p: ProductState, variant: Variant): boolean {
    if (p.status !== 'published') return false
    if (variant === 'A' && p.abParticipation === 'b_only') return false
    return this.publicPresentations(p, variant).length > 0
  }

  private publicPresentations(p: ProductState, variant: Variant): Product['presentations'] {
    return p.presentations
      .map(pr => ({ id: pr.id, kind: pr.kind, volumeMl: pr.volumeMl, priceCents: pr.priceCents, availability: this.availabilityOf(pr) }))
      .filter(pr => variant === 'B' || pr.availability.state === 'ready')
  }

  listPublic(variant: Variant): ProductSummary[] {
    return [...this.products.values()]
      .filter(p => this.visibleFor(p, variant))
      .map((p) => {
        const presentations = this.publicPresentations(p, variant)
        return {
          id: p.id,
          slug: p.data.slug,
          brand: p.data.brand,
          name: p.data.name,
          image: p.data.images[0] ?? null,
          fromPriceCents: Math.min(...presentations.map(x => x.priceCents)),
          availability: bestAvailability(presentations.map(x => x.availability)),
          presentations,
        }
      })
  }

  getPublic(slug: string, variant: Variant): Product {
    const p = [...this.products.values()].find(x => x.data.slug === slug)
    // Fora da variante responde igual a "não existe".
    if (!p || !this.visibleFor(p, variant)) return fail('not_found', 'Perfume não encontrado.')
    return { id: p.id, ...p.data, presentations: this.publicPresentations(p, variant) }
  }

  // ---------- painel ----------

  private find(id: string): ProductState {
    return this.products.get(id) ?? fail('not_found', 'Perfume não encontrado.')
  }

  private findPresentation(id: string): { product: ProductState, presentation: PresentationState } {
    for (const product of this.products.values()) {
      const presentation = product.presentations.find(x => x.id === id)
      if (presentation) return { product, presentation }
    }
    return fail('not_found', 'Apresentação não encontrada.')
  }

  private toAdmin(p: ProductState): AdminProduct {
    return {
      id: p.id,
      status: p.status,
      updatedAt: p.updatedAt,
      abParticipation: p.abParticipation,
      ...p.data,
      presentations: p.presentations.map(pr => ({
        id: pr.id,
        kind: pr.kind,
        volumeMl: pr.volumeMl,
        priceCents: pr.priceCents,
        dispatchDays: pr.dispatchDays,
        interestLotMinimum: pr.interestLotMinimum,
        stockQuantity: stockOf(pr),
        availability: this.availabilityOf(pr),
      })),
    }
  }

  private touch(p: ProductState) {
    p.updatedAt = this.now().toISOString()
  }

  private assertSlugFree(slug: string, exceptId?: string) {
    if ([...this.products.values()].some(p => p.data.slug === slug && p.id !== exceptId)) {
      fail('slug_taken', 'Já existe um perfume com este endereço (slug).')
    }
  }

  listAdmin(): AdminProduct[] {
    return [...this.products.values()].map(p => this.toAdmin(p))
  }

  getAdmin(id: string): AdminProduct {
    return this.toAdmin(this.find(id))
  }

  create(input: ProductInput): AdminProduct {
    this.assertSlugFree(input.slug)
    const { presentations, abParticipation, ...data } = input
    const state: ProductState = {
      id: this.newId('prd'),
      status: 'draft',
      updatedAt: this.now().toISOString(),
      abParticipation,
      data,
      presentations: presentations.map(pr => ({
        id: this.newId('pre'),
        kind: pr.kind,
        volumeMl: pr.volumeMl,
        priceCents: pr.priceCents,
        dispatchDays: pr.dispatchDays,
        interestLotMinimum: pr.interestLotMinimum,
        lots: [],
        adjustments: [],
        offers: [],
        interest: [],
      })),
    }
    this.products.set(state.id, state)
    return this.toAdmin(state)
  }

  update(id: string, patch: ProductPatch): AdminProduct {
    const p = this.find(id)
    if (patch.expectedUpdatedAt !== p.updatedAt) {
      fail('stale_write', 'Este perfume foi alterado por outra pessoa. Recarregue antes de salvar.')
    }
    const { expectedUpdatedAt: _ignored, presentations, abParticipation, ...data } = patch
    if (data.slug && data.slug !== p.data.slug) this.assertSlugFree(data.slug, id)
    Object.assign(p.data, data)
    if (abParticipation) p.abParticipation = abParticipation
    if (presentations) {
      p.presentations = presentations.map((pr) => {
        const existing = pr.id ? p.presentations.find(x => x.id === pr.id) : undefined
        if (pr.id && !existing) return fail('validation_error', 'Apresentação desconhecida neste perfume.')
        return {
          ...(existing ?? { lots: [], adjustments: [], offers: [], interest: [] }),
          id: existing?.id ?? this.newId('pre'),
          kind: pr.kind,
          volumeMl: pr.volumeMl,
          priceCents: pr.priceCents,
          dispatchDays: pr.dispatchDays,
          interestLotMinimum: pr.interestLotMinimum,
        }
      })
    }
    this.touch(p)
    return this.toAdmin(p)
  }

  publish(id: string): AdminProduct {
    const p = this.find(id)
    if (!p.data.description.trim()) fail('validation_error', 'Escreva a descrição antes de publicar.')
    if (!p.presentations.length) fail('validation_error', 'Cadastre ao menos uma apresentação antes de publicar.')
    p.status = 'published'
    this.touch(p)
    return this.toAdmin(p)
  }

  deactivate(id: string): AdminProduct {
    const p = this.find(id)
    p.status = 'inactive'
    this.touch(p)
    return this.toAdmin(p)
  }

  addLot(presentationId: string, input: StockLotInput) {
    const { product, presentation } = this.findPresentation(presentationId)
    const lot = { id: this.newId('lot'), presentationId, ...input }
    presentation.lots.push(lot)
    this.touch(product)
    return lot
  }

  addAdjustment(presentationId: string, input: StockAdjustmentInput, author = 'operador') {
    const { product, presentation } = this.findPresentation(presentationId)
    if (stockOf(presentation) + input.delta < 0) {
      fail('insufficient_stock', 'O ajuste deixaria o estoque negativo.')
    }
    const adjustment = { id: this.newId('adj'), presentationId, ...input, author, createdAt: this.now().toISOString() }
    presentation.adjustments.push(adjustment)
    this.touch(product)
    return adjustment
  }

  addSupplierOffer(presentationId: string, input: SupplierOfferInput): SupplierOffer {
    const { product, presentation } = this.findPresentation(presentationId)
    if (input.leadTimeDays.min > input.leadTimeDays.max) fail('validation_error', 'O prazo mínimo não pode passar do máximo.')
    const offer = { id: this.newId('off'), presentationId, ...input }
    presentation.offers.push(offer)
    this.touch(product)
    return offer
  }

  stockHistory(presentationId: string): StockHistoryEntry[] {
    const { presentation } = this.findPresentation(presentationId)
    return [
      ...presentation.lots.map(l => ({ type: 'lot' as const, ...l })),
      ...presentation.adjustments.map(a => ({ type: 'adjustment' as const, ...a })),
    ].sort((a, b) => ('receivedAt' in b ? b.receivedAt : b.createdAt).localeCompare('receivedAt' in a ? a.receivedAt : a.createdAt))
  }

  interestList(presentationId: string): InterestSignup[] {
    return this.findPresentation(presentationId).presentation.interest
  }

  // ---------- inscrição pública ----------

  signUpInterest(presentationId: string, input: InterestSignupInput, variant: Variant): InterestSignup {
    const { product, presentation } = this.findPresentation(presentationId)
    const visible = this.visibleFor(product, variant) && this.publicPresentations(product, variant).some(x => x.id === presentationId)
    if (!visible) return fail('not_found', 'Apresentação não encontrada.')
    if (this.availabilityOf(presentation).state !== 'interest_list') {
      return fail('validation_error', 'Esta apresentação não tem lista de interesse.')
    }
    const signup = { id: this.newId('int'), presentationId, contact: input.contact, consent: true as const, createdAt: this.now().toISOString() }
    presentation.interest.push(signup)
    return signup
  }
}
