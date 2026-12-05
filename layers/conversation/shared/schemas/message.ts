// Contrato da conversa (MIR-63): uma definição só, usada pelo servidor e pelo cliente.
// Mensagens são listas de partes tipadas; a UI nunca faz parse de texto livre.
import { z } from 'zod'
import { productSummarySchema, sensoryProfileSchema } from '#catalog/schemas/product'

export const MESSAGE_MAX_LENGTH = 1000

export const messageRoleSchema = z.enum(['user', 'assistant'])
export const messageStatusSchema = z.enum(['pending', 'streaming', 'complete', 'error'])

export const suggestionSchema = z.object({
  id: z.string().min(1),
  /** O que aparece no chip. */
  label: z.string().min(1),
  /** O que é enviado. Padrão: `label`. */
  prompt: z.string().min(1).optional(),
  /** `action` dispara um fluxo (ex.: "Comparar fragrâncias"), não só texto. */
  kind: z.enum(['reply', 'action']).optional(),
})

export const moodOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  description: z.string().optional(),
  prompt: z.string().min(1),
})

/** Perfume com o perfil sensorial, para as barras lado a lado. */
export const productComparisonSchema = productSummarySchema.extend({
  profile: sensoryProfileSchema,
})

export const messagePartSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('text'), text: z.string() }),
  z.object({ type: z.literal('product-carousel'), products: z.array(productSummarySchema).min(1) }),
  z.object({ type: z.literal('product-comparison'), products: z.array(productComparisonSchema).min(2) }),
  z.object({ type: z.literal('suggestions'), items: z.array(suggestionSchema).min(1) }),
  z.object({ type: z.literal('mood-picker'), options: z.array(moodOptionSchema).min(1) }),
])

export const errorCodeSchema = z.enum(['provider_timeout', 'rate_limited', 'conversation_limit', 'internal', 'network'])

export const messageErrorSchema = z.object({
  code: errorCodeSchema,
  message: z.string(),
  retryable: z.boolean(),
})

export const messageSchema = z.object({
  id: z.string().min(1),
  role: messageRoleSchema,
  status: messageStatusSchema,
  parts: z.array(messagePartSchema),
  createdAt: z.iso.datetime(),
  /** Preenchido quando `status` é `error`. A parte que já chegou é mantida. */
  error: messageErrorSchema.optional(),
  /** A pessoa tocou em "Parar". O que chegou até ali fica. */
  stopped: z.boolean().optional(),
})

/** Corpo de `POST /api/conversation/[id]/messages`. */
export const sendMessageInputSchema = z.object({
  text: z
    .string({ error: 'Escreva uma mensagem.' })
    .trim()
    .min(1, 'Escreva uma mensagem.')
    .max(MESSAGE_MAX_LENGTH, `A mensagem pode ter até ${MESSAGE_MAX_LENGTH} caracteres.`),
  /** Turnos anteriores, só texto, para o modelo ter contexto. O servidor não guarda nada. */
  history: z
    .array(z.object({ role: messageRoleSchema, text: z.string().max(4000) }))
    .max(40)
    .optional(),
})
