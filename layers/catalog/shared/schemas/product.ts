// Contrato público do catálogo (MIR-61): o que o cliente vê.
// Uma definição só: o tipo TS sai do schema (`#catalog/types/product`).
// Preço sempre em centavos inteiros. Quantidade de estoque nunca aparece aqui.
import { z } from 'zod'

export const centsSchema = z.number().int().nonnegative()
const days = z.number().int().nonnegative()

/** Única forma de a UI saber se algo pode ser comprado. */
export const availabilitySchema = z.discriminatedUnion('state', [
  /** Pronta entrega. `lowStock` sem expor a quantidade. */
  z.strictObject({ state: z.literal('ready'), dispatchDays: days, lowStock: z.boolean() }),
  /** Encomenda confirmada com o fornecedor. Prazo já soma fornecedor, envase e transporte. */
  z.strictObject({
    state: z.literal('on_order'),
    leadTimeDays: z.strictObject({ min: days, max: days }).refine(d => d.min <= d.max, 'min > max'),
    confirmedUntil: z.iso.datetime(),
  }),
  /** Depende de formar lote. Sem cobrança. */
  z.strictObject({ state: z.literal('interest_list'), lotMinimum: z.number().int().positive() }),
  /** Esgotado ou sem oferta. */
  z.strictObject({ state: z.literal('unavailable') }),
])

export const availabilityStates = ['ready', 'on_order', 'interest_list', 'unavailable'] as const

export const presentationKindSchema = z.enum(['decant', 'bottle'])

export const presentationSchema = z.object({
  id: z.string().min(1),
  kind: presentationKindSchema,
  volumeMl: z.number().positive(),
  priceCents: centsSchema,
  availability: availabilitySchema,
})

export const productImageSchema = z.object({
  url: z.string().min(1),
  alt: z.string().min(1),
  credit: z.string().optional(),
})

/** Doçura, Frescor, Intensidade e Fixação, de 0 a 1. */
export const sensoryProfileSchema = z.object({
  sweetness: z.number().min(0).max(1),
  freshness: z.number().min(0).max(1),
  intensity: z.number().min(0).max(1),
  longevity: z.number().min(0).max(1),
})

export const olfactoryNotesSchema = z.object({
  top: z.array(z.string().min(1)),
  heart: z.array(z.string().min(1)),
  base: z.array(z.string().min(1)),
})

export const accordSchema = z.enum([
  'warm', 'fresh', 'sweet', 'woody', 'spicy', 'floral', 'citrus', 'oud', 'amber', 'gourmand', 'aquatic', 'leather', 'smoky', 'musky',
])

export const occasionSchema = z.enum(['day', 'night', 'work', 'date', 'gym', 'special', 'summer', 'winter'])

/** Perfume publicado, como o detalhe mostra. */
export const productSchema = z.object({
  id: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  brand: z.string().min(1),
  name: z.string().min(1),
  /** Concentração ou edição: "Eau de Parfum", "Intense". */
  version: z.string().min(1).nullable(),
  /** Texto próprio, escrito no painel. */
  description: z.string(),
  notes: olfactoryNotesSchema,
  profile: sensoryProfileSchema,
  accords: z.array(accordSchema),
  occasions: z.array(occasionSchema),
  /** Página oficial da marca para o perfume. */
  sourceUrl: z.url().nullable(),
  /** Só imagens autorizadas. Vazio = sem imagem. */
  images: z.array(productImageSchema),
  presentations: z.array(presentationSchema).min(1),
})

/** O que o card e a conversa usam. */
export const productSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  brand: z.string().min(1),
  name: z.string().min(1),
  image: productImageSchema.nullable(),
  /** Menor preço entre as apresentações. */
  fromPriceCents: centsSchema,
  /** Melhor estado de disponibilidade entre as apresentações. */
  availability: availabilitySchema,
  presentations: z.array(presentationSchema).min(1),
})

export const productListSchema = z.object({ items: z.array(productSummarySchema) })
