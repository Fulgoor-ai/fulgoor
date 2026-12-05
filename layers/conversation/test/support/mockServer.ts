// Servidor simulado da conversa rodando em memória: o mesmo handler da rota,
// atrás de um `fetch` falso. Testa cliente e servidor juntos, sem rede.
import { createApp, createRouter, toWebHandler } from 'h3'
import { createMessagesHandler } from '../../server/scenarios/handler'

export function createMockServer(options: { delayMs?: number } = {}) {
  const router = createRouter().post('/api/conversation/:id/messages', createMessagesHandler({ delayMs: options.delayMs ?? 0 }))
  const handler = toWebHandler(createApp().use(router))
  const requests: Request[] = []

  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(typeof input === 'string' ? input : input.toString(), 'http://localhost')
    const request = new Request(url, init)
    requests.push(request)
    // O handler lê o corpo da cópia; o original fica legível para o teste.
    return handler(request.clone())
  }

  return { fetch, requests }
}

/** Lê um corpo SSE inteiro e devolve os JSON de cada `data:`. */
export async function readSse(res: Response): Promise<unknown[]> {
  const body = await res.text()
  return body
    .split('\n\n')
    .map(block => block.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n'))
    .filter(Boolean)
    .map(d => JSON.parse(d))
}
