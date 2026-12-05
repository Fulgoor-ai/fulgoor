// Contrato do painel /admin (MIR-61). Aqui aparece quantidade de estoque e custo,
// que nunca vão para o cliente.
import { z } from 'zod'
import {
  accordSchema,
  centsSchema,
  olfactoryNotesSchema,
  occasionSchema,
  presentationKindSchema,
  productImageSchema,
  productSchema,
  sensoryProfileSchema,
} from './product'

export const productStatusSchema = z.enum(['draft', 'published', 'inactive'])

/** Participação no teste A/B (regra na MIR-95). */
export const abParticipationSchema = z.enum(['both', 'b_only'])

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use só letras minúsculas, números e hífens.')

export const presentationInputSchema = z.object({
  kind: presentationKindSchema,
  volumeMl: z.number().positive('Volume deve ser maior que zero.'),
  priceCents: centsSchema,
  /** Dias para despachar quando há estoque. */
  dispatchDays: z.number().int().nonnegative(),
  /** Mínimo para formar lote. `null` = esta apresentação não tem lista de interesse. */
  interestLotMinimum: z.number().int().positive().nullable(),
})

/** Rascunho: tudo que o operador edita. */
export const productInputSchema = z.object({
  slug,
  brand: z.string().trim().min(1, 'Informe a marca.'),
  name: z.string().trim().min(1, 'Informe o nome.'),
  version: z.string().trim().min(1).nullable(),
  description: z.string(),
  notes: olfactoryNotesSchema,
  profile: sensoryProfileSchema,
  accords: z.array(accordSchema),
  occasions: z.array(occasionSchema),
  sourceUrl: z.url('URL inválida.').nullable(),
  images: z.array(productImageSchema),
  abParticipation: abParticipationSchema,
  presentations: z.array(presentationInputSchema.extend({ id: z.string().min(1).optional() })).min(1, 'Cadastre ao menos uma apresentação.'),
})

export const stockLotSchema = z.object({
  id: z.string().min(1),
  presentationId: z.string().min(1),
  quantity: z.number().int().positive(),
  receivedAt: z.iso.datetime(),
  unitCostCents: centsSchema,
})

export const stockAdjustmentSchema = z.object({
  id: z.string().min(1),
  presentationId: z.string().min(1),
  /** Positivo ou negativo, nunca zero. */
  delta: z.number().int().refine(n => n !== 0, 'Ajuste não pode ser zero.'),
  reason: z.string().trim().min(1, 'Informe o motivo.'),
  author: z.string().min(1),
  createdAt: z.iso.datetime(),
})

export const supplierOfferSchema = z.object({
  id: z.string().min(1),
  presentationId: z.string().min(1),
  supplier: z.string().trim().min(1),
  costCents: centsSchema,
  priceCents: centsSchema,
  /** Prazo total (fornecedor + envase + transporte). */
  leadTimeDays: z.object({ min: z.number().int().nonnegative(), max: z.number().int().nonnegative() }),
  confirmedAt: z.iso.datetime(),
  validUntil: z.iso.datetime(),
})

export const interestSignupSchema = z.object({
  id: z.string().min(1),
  presentationId: z.string().min(1),
  contact: z.string().min(1),
  /** Consentimento LGPD explícito. */
  consent: z.literal(true),
  createdAt: z.iso.datetime(),
})

/** Apresentação vista pelo painel: entrada + estoque real e disponibilidade calculada. */
export const adminPresentationSchema = presentationInputSchema.extend({
  id: z.string().min(1),
  stockQuantity: z.number().int(),
  availability: productSchema.shape.presentations.element.shape.availability,
})

export const adminProductSchema = productInputSchema.extend({
  id: z.string().min(1),
  status: productStatusSchema,
  updatedAt: z.iso.datetime(),
  presentations: z.array(adminPresentationSchema).min(1),
})

export const stockHistoryEntrySchema = z.discriminatedUnion('type', [
  stockLotSchema.extend({ type: z.literal('lot') }),
  stockAdjustmentSchema.extend({ type: z.literal('adjustment') }),
])

// Corpos de requisição
export const productPatchSchema = productInputSchema.partial().extend({
  /** Controle de concorrência: o `updatedAt` que o operador viu. */
  expectedUpdatedAt: z.iso.datetime(),
})
export const stockLotInputSchema = stockLotSchema.pick({ quantity: true, receivedAt: true, unitCostCents: true })
export const stockAdjustmentInputSchema = stockAdjustmentSchema.pick({ delta: true, reason: true })
export const supplierOfferInputSchema = supplierOfferSchema.omit({ id: true, presentationId: true })
export const interestSignupInputSchema = z.object({
  contact: z.string().trim().min(3, 'Informe um e-mail ou WhatsApp.').max(200),
  consent: z.literal(true, 'É preciso aceitar o contato para entrar na lista.'),
})
