// Persistência das conversas no aparelho (localStorage), com versão do formato.
// Dado inválido ou de versão antiga é descartado sem quebrar a página.
import { z } from 'zod'
import { messageSchema } from '#conversation/schemas/message'
import type { Message } from '#conversation/types/message'

export const CONVERSATION_STORAGE_KEY = 'fulgoor:conversations'
export const CONVERSATION_STORAGE_VERSION = 1
/** Conversas mais antigas que isso saem do aparelho. */
export const CONVERSATION_STORAGE_LIMIT = 30

export const conversationSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  messages: z.array(messageSchema),
})

export type Conversation = z.infer<typeof conversationSchema>

const envelopeSchema = z.object({
  version: z.literal(CONVERSATION_STORAGE_VERSION),
  conversations: z.array(z.unknown()),
})

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  }
  catch {
    return null // modo privado de alguns navegadores lança no acesso
  }
}

/** Uma resposta que estava chegando quando a página fechou não volta mais. */
function settleInterrupted(m: Message): Message {
  if (m.status !== 'pending' && m.status !== 'streaming') return m
  if (m.role === 'user') return { ...m, status: 'complete' }
  return {
    ...m,
    status: 'error',
    error: { code: 'network', message: 'A resposta foi interrompida.', retryable: true },
  }
}

export function loadConversations(): Conversation[] {
  const store = storage()
  const raw = store?.getItem(CONVERSATION_STORAGE_KEY)
  if (!raw) return []

  let json: unknown
  try {
    json = JSON.parse(raw)
  }
  catch {
    store?.removeItem(CONVERSATION_STORAGE_KEY)
    return []
  }

  const envelope = envelopeSchema.safeParse(json)
  if (!envelope.success) {
    store?.removeItem(CONVERSATION_STORAGE_KEY)
    return []
  }

  return envelope.data.conversations.flatMap((c) => {
    const parsed = conversationSchema.safeParse(c)
    if (!parsed.success) return []
    return [{ ...parsed.data, messages: parsed.data.messages.map(settleInterrupted) }]
  })
}

export function saveConversations(conversations: Conversation[]): void {
  const store = storage()
  if (!store) return
  const recent = [...conversations]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, CONVERSATION_STORAGE_LIMIT)
  try {
    store.setItem(
      CONVERSATION_STORAGE_KEY,
      JSON.stringify({ version: CONVERSATION_STORAGE_VERSION, conversations: recent }),
    )
  }
  catch {
    // Cota cheia: a conversa segue em memória. Não vale quebrar o chat por isso.
  }
}
