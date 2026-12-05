// Eventos do stream SSE de `POST /api/conversation/[id]/messages`.
// Cada evento SSE tem `data:` com um JSON destes. Partes ricas chegam inteiras
// no `part-start`; só `text` cresce por `text-delta`.
import { z } from 'zod'
import { errorCodeSchema, messagePartSchema } from './message'

const index = z.number().int().nonnegative()

export const streamEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('message-start'), messageId: z.string().min(1), createdAt: z.iso.datetime() }),
  z.object({ type: z.literal('part-start'), index, part: messagePartSchema }),
  z.object({ type: z.literal('text-delta'), index, delta: z.string() }),
  z.object({ type: z.literal('part-complete'), index }),
  z.object({ type: z.literal('message-complete'), messageId: z.string().min(1) }),
  z.object({
    type: z.literal('error'),
    code: errorCodeSchema.exclude(['network']),
    message: z.string(),
    retryable: z.boolean(),
  }),
])

/** Corpo de resposta 4xx/5xx antes do stream abrir. */
export const apiErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
})
