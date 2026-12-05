// Núcleo da conversa (MIR-68): envio otimista, montagem da resposta parte por
// parte a partir do stream, parar, tentar de novo e guardar no aparelho.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { MESSAGE_MAX_LENGTH } from '#conversation/schemas/message'
import type { Message, MessageError } from '#conversation/types/message'
import type { StreamEvent } from '#conversation/types/stream'
import { MessageStreamError, useMessageStream } from '../composables/useMessageStream'
import { type Conversation, loadConversations, saveConversations } from '../utils/conversationStorage'

export type SendResult = { ok: true } | { ok: false, reason: 'empty' | 'too_long' | 'busy' | 'not_found' }

export interface SendOptions {
  /** Só em testes e no QA: força um cenário do servidor simulado. */
  scenario?: string
}

const TITLE_MAX = 60
const HISTORY_MAX = 20

const newId = (prefix: string) =>
  `${prefix}_${globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`}`

const nowIso = () => new Date().toISOString()

const nextFrame = (cb: () => void): (() => void) => {
  if (typeof requestAnimationFrame === 'function') {
    const id = requestAnimationFrame(cb)
    return () => cancelAnimationFrame(id)
  }
  const id = setTimeout(cb, 16)
  return () => clearTimeout(id)
}

const textOf = (m: Message) =>
  m.parts.flatMap(p => (p.type === 'text' ? [p.text] : [])).join('\n').trim()

const isOpen = (m: Message | undefined) => m?.status === 'pending' || m?.status === 'streaming'

export const useConversationStore = defineStore('conversation', () => {
  const conversations = ref<Record<string, Conversation>>({})
  const hydrated = ref(false)
  /** Um AbortController por conversa (só há uma resposta aberta por vez). Fora do estado reativo. */
  const controllers = new Map<string, AbortController>()
  const { stream } = useMessageStream()

  const list = computed(() =>
    Object.values(conversations.value).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
  )

  const get = (id: string): Conversation | undefined => conversations.value[id]

  /** Há resposta pendente ou chegando: bloqueia novo envio. */
  const isBusy = (id: string) => isOpen(get(id)?.messages.at(-1))

  function persist() {
    saveConversations(Object.values(conversations.value))
  }

  function hydrate() {
    if (hydrated.value) return
    for (const c of loadConversations()) {
      // O que já está em memória (conversa começada antes de hidratar) ganha.
      conversations.value[c.id] ??= c
    }
    hydrated.value = true
  }

  function create(): string {
    const id = newId('conv')
    const at = nowIso()
    conversations.value[id] = { id, title: '', createdAt: at, updatedAt: at, messages: [] }
    return id
  }

  function remove(id: string) {
    controllers.get(id)?.abort()
    conversations.value = Object.fromEntries(Object.entries(conversations.value).filter(([key]) => key !== id))
    persist()
  }

  function stop(id: string) {
    controllers.get(id)?.abort()
  }

  async function respond(conversationId: string, userMessageId: string, options: SendOptions) {
    const conversation = get(conversationId)!
    const at = nowIso()
    const assistantId = newId('msg')
    conversation.messages.push({ id: assistantId, role: 'assistant', status: 'pending', parts: [], createdAt: at })
    conversation.updatedAt = at
    persist()

    // Sempre pelo proxy reativo, nunca pelo objeto cru.
    const assistant = () => get(conversationId)?.messages.find(m => m.id === assistantId)
    const userMessage = () => get(conversationId)?.messages.find(m => m.id === userMessageId)

    const userIndex = conversation.messages.findIndex(m => m.id === userMessageId)
    const history = conversation.messages
      .slice(0, userIndex)
      .filter(m => m.status === 'complete')
      .map(m => ({ role: m.role, text: textOf(m) }))
      .filter(h => h.text)
      .slice(-HISTORY_MAX)

    // Texto chega em lote por frame, não a cada token.
    const pending = new Map<number, string>()
    let cancelFrame: (() => void) | null = null
    const flush = () => {
      cancelFrame?.()
      cancelFrame = null
      const msg = assistant()
      if (msg) {
        for (const [index, delta] of pending) {
          const part = msg.parts[index]
          if (part?.type === 'text') part.text += delta
        }
      }
      pending.clear()
    }
    const schedule = () => {
      cancelFrame ??= nextFrame(() => {
        cancelFrame = null
        flush()
      })
    }

    const fail = (error: MessageError) => {
      const msg = assistant()
      if (msg) {
        msg.status = 'error'
        msg.error = error
      }
    }

    const apply = (event: StreamEvent) => {
      const msg = assistant()
      if (!msg) return
      switch (event.type) {
        case 'message-start':
          msg.status = 'streaming'
          break
        case 'part-start':
          msg.status = 'streaming'
          msg.parts[event.index] = event.part
          break
        case 'text-delta':
          pending.set(event.index, (pending.get(event.index) ?? '') + event.delta)
          schedule()
          break
        case 'part-complete':
          flush()
          break
        case 'message-complete':
          flush()
          msg.status = 'complete'
          break
        case 'error':
          flush()
          fail({ code: event.code, message: event.message, retryable: event.retryable })
          break
      }
    }

    const controller = new AbortController()
    controllers.set(conversationId, controller)
    const text = textOf(userMessage()!)

    try {
      await stream({ conversationId, text, history, signal: controller.signal, onEvent: apply, scenario: options.scenario })
      flush()
      // O stream fechou sem `message-complete` nem `error`.
      if (isOpen(assistant())) fail({ code: 'network', message: 'A resposta foi interrompida.', retryable: true })
    }
    catch (err) {
      flush()
      const msg = assistant()
      if (controller.signal.aborted) {
        // "Parar": fica o que chegou. Sem nada, a bolha vazia sai.
        if (msg && isOpen(msg)) {
          if (msg.parts.length) {
            msg.status = 'complete'
            msg.stopped = true
          }
          else {
            const list = get(conversationId)!.messages
            list.splice(list.indexOf(msg), 1)
          }
        }
      }
      else {
        const error: MessageError = err instanceof MessageStreamError
          ? { code: err.code === 'network' ? 'network' : toKnownCode(err.code), message: err.message, retryable: err.retryable }
          : { code: 'internal', message: 'Algo deu errado do nosso lado. Tente de novo.', retryable: true }

        if (msg && msg.parts.length === 0) {
          // Nada chegou: o erro é do envio. A mensagem da pessoa fica marcada e o texto, preservado.
          const list = get(conversationId)!.messages
          list.splice(list.indexOf(msg), 1)
          const user = userMessage()
          if (user) {
            user.status = 'error'
            user.error = error
          }
        }
        else {
          fail(error)
        }
      }
    }
    finally {
      if (controllers.get(conversationId) === controller) controllers.delete(conversationId)
      const c = get(conversationId)
      if (c) c.updatedAt = nowIso()
      persist()
    }
  }

  async function send(conversationId: string, raw: string, options: SendOptions = {}): Promise<SendResult> {
    const conversation = get(conversationId)
    if (!conversation) return { ok: false, reason: 'not_found' }
    const text = raw.trim()
    if (!text) return { ok: false, reason: 'empty' }
    if (text.length > MESSAGE_MAX_LENGTH) return { ok: false, reason: 'too_long' }
    if (isBusy(conversationId)) return { ok: false, reason: 'busy' }

    const id = newId('msg')
    conversation.messages.push({ id, role: 'user', status: 'complete', parts: [{ type: 'text', text }], createdAt: nowIso() })
    if (!conversation.title) conversation.title = text.length > TITLE_MAX ? `${text.slice(0, TITLE_MAX - 1)}…` : text

    await respond(conversationId, id, options)
    return { ok: true }
  }

  /**
   * Tenta de novo a partir de uma mensagem com erro: a da pessoa (falha no envio)
   * ou a da IA (resposta interrompida). Tudo depois da mensagem da pessoa sai.
   */
  async function retry(conversationId: string, messageId: string, options: SendOptions = {}): Promise<SendResult> {
    const conversation = get(conversationId)
    if (!conversation) return { ok: false, reason: 'not_found' }
    if (isBusy(conversationId)) return { ok: false, reason: 'busy' }

    const index = conversation.messages.findIndex(m => m.id === messageId)
    if (index === -1) return { ok: false, reason: 'not_found' }
    const userIndex = conversation.messages.findLastIndex((m, i) => i <= index && m.role === 'user')
    if (userIndex === -1) return { ok: false, reason: 'not_found' }

    conversation.messages.splice(userIndex + 1)
    const user = conversation.messages[userIndex]!
    user.status = 'complete'
    delete user.error

    await respond(conversationId, user.id, options)
    return { ok: true }
  }

  return { conversations, hydrated, list, get, isBusy, hydrate, create, remove, send, stop, retry }
})

function toKnownCode(code: string): MessageError['code'] {
  return code === 'provider_timeout' || code === 'rate_limited' || code === 'conversation_limit' ? code : 'internal'
}
