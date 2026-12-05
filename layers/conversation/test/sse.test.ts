import { describe, expect, it } from 'vitest'
import { createSseParser } from '../app/utils/sse'

describe('createSseParser', () => {
  it('devolve o data de cada evento completo', () => {
    const p = createSseParser()
    expect(p.feed('data: {"a":1}\n\ndata: {"b":2}\n\n')).toEqual(['{"a":1}', '{"b":2}'])
  })

  it('junta pedaços cortados no meio da linha', () => {
    const p = createSseParser()
    expect(p.feed('da')).toEqual([])
    expect(p.feed('ta: {"a"')).toEqual([])
    expect(p.feed(':1}\n')).toEqual([])
    expect(p.feed('\n')).toEqual(['{"a":1}'])
  })

  it('junta várias linhas de data com quebra de linha', () => {
    const p = createSseParser()
    expect(p.feed('data: linha 1\ndata: linha 2\n\n')).toEqual(['linha 1\nlinha 2'])
  })

  it('aceita CRLF e ignora comentários, event, id e retry', () => {
    const p = createSseParser()
    expect(p.feed(': ping\r\nevent: message\r\nid: 3\r\nretry: 100\r\ndata: x\r\n\r\n')).toEqual(['x'])
  })

  it('bloco sem data não gera evento', () => {
    const p = createSseParser()
    expect(p.feed(': keep-alive\n\n')).toEqual([])
  })

  it('flush entrega o último evento sem linha em branco no fim', () => {
    const p = createSseParser()
    expect(p.feed('data: fim')).toEqual([])
    expect(p.flush()).toEqual(['fim'])
    expect(p.flush()).toEqual([])
  })
})
