// Parser mínimo de Server-Sent Events. `EventSource` não faz POST, então o
// cliente lê o corpo do `fetch` e passa os pedaços para cá.
// Suporta `data:` em várias linhas, comentários (`:`), CRLF e pedaços cortados
// no meio de uma linha. Ignora `event:`, `id:` e `retry:` (o tipo vem no JSON).

export interface SseParser {
  /** Recebe um pedaço do corpo e devolve o `data` de cada evento completo. */
  feed: (chunk: string) => string[]
  /** Fecha o stream: devolve o evento pendente, se o corpo não terminou com linha em branco. */
  flush: () => string[]
}

export function createSseParser(): SseParser {
  let buffer = ''
  let data: string[] = []

  const dispatch = (out: string[]) => {
    if (data.length) out.push(data.join('\n'))
    data = []
  }

  const processLine = (line: string, out: string[]) => {
    if (line === '') return dispatch(out)
    if (line.startsWith(':')) return
    const colon = line.indexOf(':')
    const field = colon === -1 ? line : line.slice(0, colon)
    let value = colon === -1 ? '' : line.slice(colon + 1)
    if (value.startsWith(' ')) value = value.slice(1)
    if (field === 'data') data.push(value)
  }

  return {
    feed(chunk) {
      const out: string[] = []
      buffer += chunk
      const lines = buffer.split(/\r\n|\r|\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) processLine(line, out)
      return out
    },
    flush() {
      const out: string[] = []
      if (buffer) processLine(buffer, out)
      buffer = ''
      dispatch(out)
      return out
    },
  }
}
