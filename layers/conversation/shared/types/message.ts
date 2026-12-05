import type { z } from 'zod'
import type {
  errorCodeSchema,
  messageErrorSchema,
  messagePartSchema,
  messageRoleSchema,
  messageSchema,
  messageStatusSchema,
  moodOptionSchema,
  productComparisonSchema,
  sendMessageInputSchema,
  suggestionSchema,
} from '../schemas/message'

export type MessageRole = z.infer<typeof messageRoleSchema>
export type MessageStatus = z.infer<typeof messageStatusSchema>
export type Suggestion = z.infer<typeof suggestionSchema>
export type MoodOption = z.infer<typeof moodOptionSchema>
export type ProductComparison = z.infer<typeof productComparisonSchema>
export type MessagePart = z.infer<typeof messagePartSchema>
export type MessagePartType = MessagePart['type']
export type MessageErrorCode = z.infer<typeof errorCodeSchema>
export type MessageError = z.infer<typeof messageErrorSchema>
export type Message = z.infer<typeof messageSchema>
export type SendMessageInput = z.input<typeof sendMessageInputSchema>
