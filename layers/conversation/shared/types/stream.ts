import type { z } from 'zod'
import type { apiErrorSchema, streamEventSchema } from '../schemas/stream'

export type StreamEvent = z.infer<typeof streamEventSchema>
export type StreamEventType = StreamEvent['type']
export type ApiError = z.infer<typeof apiErrorSchema>
