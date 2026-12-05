import { z } from 'zod'

export const catalogErrorCodeSchema = z.enum([
  'not_found',
  'validation_error',
  'unauthorized',
  'forbidden',
  'slug_taken',
  'stale_write',
  'insufficient_stock',
])

/** Corpo de toda resposta de erro do catálogo e do painel. */
export const catalogErrorSchema = z.object({
  code: catalogErrorCodeSchema,
  message: z.string(),
})
