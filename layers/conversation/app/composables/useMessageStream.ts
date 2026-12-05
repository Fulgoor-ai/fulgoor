// Consome o SSE de `POST /api/conversation/[id]/messages`: um lugar só para
// transporte, parse e validação. Quem aplica no estado é o store.
import { apiErrorSchema, streamEventSchema } from '#conversation/schemas/stream'
import type { SendMessageInput } from '#conversation/types/message'
import type { StreamEvent } from '#conversation/types/stream'
import { createSseParser } from '../utils/sse'

export interface StreamRequest extends SendMessageInput {
  conversationId: string
  signal: AbortSignal
  onEvent: (event: StreamEvent) => void
  /** Só em testes: força um cenário do servidor simulado. */
  scenario?: string
}

/** Falha antes ou fora do stream (rede, 4xx/5xx). O `error` do stream não vira exceção. */
export class MessageStreamError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly retryable: boolean,
  ) {
    super(message)
    this.name = 'MessageStreamError'
  }
}

export function useMessageStream() {
  async function stream({ conversationId, signal, onEvent, scenario, ...body }: StreamRequest): Promise<void> {
    const query = scenario ? `?scenario=${encodeURIComponent(scenario)}` : ''
    let res: Response
    try {
      res = await fetch(`/api/conversation/${encodeURIComponent(conversationId)}/messages${query}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'accept': 'text/event-stream' },
        body: JSON.stringify(body),
        signal,
      })
    }
    catch (err) {
      if (signal.aborted) throw err
      throw new MessageStreamError('network', 'Sem conexão. Confira a internet e tente de novo.', true)
    }

    if (!res.ok || !res.body) {
      const parsed = apiErrorSchema.safeParse(await res.json().catch(() => null))
      throw new MessageStreamError(
        parsed.success ? parsed.data.code : 'internal',
        parsed.success ? parsed.data.message : 'Algo deu errado do nosso lado. Tente de novo.',
        res.status >= 500 || res.status === 429,
      )
    }

    const parser = createSseParser()
    const decoder = new TextDecoder()
    const reader = res.body.getReader()
    const emit = (raw: string) => {
      let json: unknown
      try {
        json = JSON.parse(raw)
      }
      catch {
        console.warn('[conversa] evento descartado: JSON inválido', raw)
        return
      }
      const parsed = streamEventSchema.safeParse(json)
      if (!parsed.success) {
        console.warn('[conversa] evento descartado: fora do contrato', json)
        return
      }
      onEvent(parsed.data)
    }

    // Nem todo runtime cancela o corpo quando o sinal aborta: cancela aqui.
    const cancel = () => void reader.cancel().catch(() => {})
    signal.addEventListener('abort', cancel, { once: true })

    try {
      for (;;) {
        const { done, value } = await reader.read()
        if (done || signal.aborted) break
        parser.feed(decoder.decode(value, { stream: true })).forEach(emit)
      }
      if (!signal.aborted) {
        parser.feed(decoder.decode()).forEach(emit)
        parser.flush().forEach(emit)
      }
    }
    catch {
      if (!signal.aborted) throw new MessageStreamError('network', 'A conexão caiu no meio da resposta.', true)
    }
    finally {
      signal.removeEventListener('abort', cancel)
      reader.releaseLock()
    }
    if (signal.aborted) throw new DOMException('Resposta interrompida.', 'AbortError')
  }

  return { stream }
}
