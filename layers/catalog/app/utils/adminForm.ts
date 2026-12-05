// Formulário de perfume do painel (MIR-87): texto digitado ⇄ corpo da API.
// Não valida regra de negócio: a API devolve os erros e a UI só mostra.
import type { Accord, Occasion } from '#catalog/types/product'
import type { AbParticipation, AdminProduct, CatalogErrorCode, ProductInput } from '#catalog/types/admin'
import { formatBRLInput, parseBRL } from './money'

export interface ImageForm { url: string, alt: string, credit: string }

export interface PresentationForm {
  /** Só em apresentação já cadastrada: preserva estoque e histórico. */
  id?: string
  kind: 'decant' | 'bottle'
  volumeMl: string
  /** Reais, como digitado: "1.299,90". */
  price: string
  dispatchDays: string
  /** Vazio = esta apresentação não tem lista de interesse. */
  interestLotMinimum: string
}

export interface ProductForm {
  slug: string
  /** Enquanto falso, o endereço acompanha marca + nome + versão. */
  slugTouched: boolean
  brand: string
  name: string
  version: string
  description: string
  notesTop: string
  notesHeart: string
  notesBase: string
  profile: { sweetness: number, freshness: number, intensity: number, longevity: number }
  accords: Accord[]
  occasions: Occasion[]
  sourceUrl: string
  images: ImageForm[]
  abParticipation: AbParticipation
  presentations: PresentationForm[]
}

export const newPresentation = (): PresentationForm => ({
  kind: 'decant', volumeMl: '5', price: '', dispatchDays: '1', interestLotMinimum: '',
})

export function emptyForm(): ProductForm {
  return {
    slug: '',
    slugTouched: false,
    brand: '',
    name: '',
    version: '',
    description: '',
    notesTop: '',
    notesHeart: '',
    notesBase: '',
    profile: { sweetness: 0.5, freshness: 0.5, intensity: 0.5, longevity: 0.5 },
    accords: [],
    occasions: [],
    sourceUrl: '',
    images: [],
    abParticipation: 'both',
    presentations: [newPresentation()],
  }
}

export function formFromProduct(p: AdminProduct): ProductForm {
  return {
    slug: p.slug,
    slugTouched: true,
    brand: p.brand,
    name: p.name,
    version: p.version ?? '',
    description: p.description,
    notesTop: p.notes.top.join(', '),
    notesHeart: p.notes.heart.join(', '),
    notesBase: p.notes.base.join(', '),
    profile: { ...p.profile },
    accords: [...p.accords],
    occasions: [...p.occasions],
    sourceUrl: p.sourceUrl ?? '',
    images: p.images.map(i => ({ url: i.url, alt: i.alt, credit: i.credit ?? '' })),
    abParticipation: p.abParticipation,
    presentations: p.presentations.map(pr => ({
      id: pr.id,
      kind: pr.kind,
      volumeMl: String(pr.volumeMl),
      price: formatBRLInput(pr.priceCents),
      dispatchDays: String(pr.dispatchDays),
      interestLotMinimum: pr.interestLotMinimum === null ? '' : String(pr.interestLotMinimum),
    })),
  }
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const suggestedSlug = (f: Pick<ProductForm, 'brand' | 'name' | 'version'>) =>
  slugify([f.name, f.version].filter(Boolean).join(' '))

const list = (text: string) => text.split(',').map(s => s.trim()).filter(Boolean)
const num = (text: string) => (text.trim() === '' ? Number.NaN : Number(text.replace(',', '.')))

/**
 * Corpo enviado à API. Número ilegível vira `null` no JSON e a API responde `validation_error`
 * com o campo, em vez de a UI inventar um valor.
 */
export function toInput(f: ProductForm): ProductInput {
  return {
    slug: f.slug.trim(),
    brand: f.brand.trim(),
    name: f.name.trim(),
    version: f.version.trim() || null,
    description: f.description,
    notes: { top: list(f.notesTop), heart: list(f.notesHeart), base: list(f.notesBase) },
    profile: { ...f.profile },
    accords: [...f.accords],
    occasions: [...f.occasions],
    sourceUrl: f.sourceUrl.trim() || null,
    images: f.images
      .filter(i => i.url.trim() || i.alt.trim() || i.credit.trim())
      .map(i => ({ url: i.url.trim(), alt: i.alt.trim(), ...(i.credit.trim() ? { credit: i.credit.trim() } : {}) })),
    abParticipation: f.abParticipation,
    presentations: f.presentations.map(pr => ({
      ...(pr.id ? { id: pr.id } : {}),
      kind: pr.kind,
      volumeMl: num(pr.volumeMl),
      priceCents: parseBRL(pr.price) as number,
      dispatchDays: num(pr.dispatchDays),
      interestLotMinimum: pr.interestLotMinimum.trim() === '' ? null : num(pr.interestLotMinimum),
    })),
  }
}

export interface AdminApiError {
  code: CatalogErrorCode | 'network'
  message: string
  /** Erro por campo, pelo caminho ("name", "presentations.0.volumeMl"). */
  fields: Record<string, string>
}

/** Lê o `{ code, message }` do contrato. A `message` de `validation_error` começa pelo campo. */
export function parseAdminError(err: unknown): AdminApiError {
  const e = err as { data?: { code?: string, message?: string }, statusCode?: number } | undefined
  const code = e?.data?.code as CatalogErrorCode | undefined
  const message = e?.data?.message
  if (!code || !message) {
    return { code: 'network', message: 'Não conseguimos falar com o servidor. Seu texto continua aqui; tente de novo.', fields: {} }
  }
  const fields: Record<string, string> = {}
  let text = message
  if (code === 'validation_error') {
    const m = /^([A-Za-z][\w.]*): (.+)$/.exec(message)
    if (m) {
      fields[m[1]!] = m[2]!
      text = m[2]!
    }
  }
  if (code === 'slug_taken') fields.slug = message
  return { code, message: text, fields }
}
