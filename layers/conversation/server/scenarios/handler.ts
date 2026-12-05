// Handler do servidor simulado (SIMULAÇÃO, MIR-63). Imports explícitos de h3
// para ser testável sem o Nitro e para rodar igual no workerd.
import { defineEventHandler, getQuery, getRouterParam, readBody, setResponseHeaders, setResponseStatus } from 'h3'
import { sendMessageInputSchema } from '#conversation/schemas/message'
import type { ApiError } from '#conversation/types/stream'
import { isScenarioId, pickScenario, scenarioEvents } from './index'

export interface MessagesHandlerOptions {
  /** Atraso entre eventos, em ms. `?delay=` sobrescreve. Zero nos testes. */
  delayMs?: number
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

export function createMessagesHandler({ delayMs = 35 }: MessagesHandlerOptions = {}) {
  return defineEventHandler(async (event) => {
    const fail = (status: number, body: ApiError) => {
      setResponseStatus(event, status)
      return body
    }

    const conversationId = getRouterParam(event, 'id')
    if (!conversationId) return fail(400, { code: 'validation_error', message: 'Conversa inválida.' })

    let body: unknown
    try {
      body = await readBody(event)
    }
    catch {
      return fail(400, { code: 'validation_error', message: 'Não entendi o envio. Tente de novo.' })
    }

    const input = sendMessageInputSchema.safeParse(body ?? {})
    if (!input.success) {
      return fail(400, { code: 'validation_error', message: input.error.issues[0]?.message ?? 'Mensagem inválida.' })
    }

    const query = getQuery(event)
    const scenario = isScenarioId(query.scenario) ? query.scenario : pickScenario(input.data.text)
    const queryDelay = Number(query.delay)
    const delay = Number.isFinite(queryDelay) ? Math.min(Math.max(queryDelay, 0), 2000) : delayMs

    const events = scenarioEvents(scenario, `msg_${crypto.randomUUID()}`)

    // ReadableStream pull-based em vez do createEventStream do h3: o EventStream
    // do h3 1.15 deixa uma rejeição sem tratamento quando o cliente cancela
    // ("Parar"). Aqui cada evento só é gerado quando o cliente lê, e o
    // cancelamento simplesmente para de puxar. Funciona igual no Node e no workerd.
    const encoder = new TextEncoder()
    let next = 0
    const sse = new ReadableStream<Uint8Array>(
      {
        async pull(controller) {
          if (next >= events.length) return controller.close()
          if (delay > 0) await sleep(delay)
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(events[next++])}\n\n`))
        },
      },
      { highWaterMark: 0 },
    )

    setResponseHeaders(event, {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    })
    return sse
  })
}
