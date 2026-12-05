import type { z } from 'zod'
import type { kitItemSchema, kitRefusalSchema } from '../schemas/kit'

export type KitItem = z.infer<typeof kitItemSchema>
export type KitRefusal = z.infer<typeof kitRefusalSchema>
export type KitResult = { ok: true } | { ok: false, reason: KitRefusal }
