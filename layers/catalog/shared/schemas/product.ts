// Contrato do perfume para card e conversa.
//
// PROVISÓRIO: subconjunto mínimo da MIR-61 (contrato do catálogo, do Codex),
// criado na MIR-63 para a conversa ter produtos tipados. Quando a MIR-61 entrar,
// este arquivo é substituído pela versão dela; os nomes e formatos aqui seguem
// a descrição da MIR-61 para a troca não mudar quem consome.
import { z } from 'zod'

const cents = z.number().int().nonnegative()
const days = z.number().int().nonnegative()

/** Única forma de a UI saber se algo pode ser comprado. */
export const availabilitySchema = z.discriminatedUnion('state', [
  z.strictObject({ state: z.literal('ready'), dispatchDays: days, lowStock: z.boolean() }),
  z.strictObject({
    state: z.literal('on_order'),
    leadTimeDays: z.strictObject({ min: days, max: days }),
    confirmedUntil: z.iso.datetime(),
  }),
  z.strictObject({ state: z.literal('interest_list'), lotMinimum: z.number().int().positive() }),
  z.strictObject({ state: z.literal('unavailable') }),
])

export const presentationSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['decant', 'bottle']),
  volumeMl: z.number().positive(),
  priceCents: cents,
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

export const productSummarySchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  brand: z.string().min(1),
  name: z.string().min(1),
  image: productImageSchema.nullable(),
  /** Menor preço entre as apresentações. */
  fromPriceCents: cents,
  /** Melhor estado de disponibilidade entre as apresentações. */
  availability: availabilitySchema,
  presentations: z.array(presentationSchema).min(1),
})
