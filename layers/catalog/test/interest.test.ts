import { describe, expect, it } from 'vitest'
import { interestCsv, maskContact } from '../app/utils/interest'

describe('maskContact', () => {
  it('e-mail: primeira letra e domínio', () => expect(maskContact('ana@exemplo.com')).toBe('a***@exemplo.com'))
  it('telefone: só os 4 últimos dígitos', () => expect(maskContact('(11) 99999-1234')).toBe('*******1234'))
  it('curto demais não vaza', () => expect(maskContact('abc')).toBe('a***'))
})

describe('interestCsv', () => {
  it('cabeçalho, escape de vírgula e aspas', () => {
    const csv = interestCsv([
      { id: '1', presentationId: 'p', contact: 'ana@exemplo.com', consent: true, createdAt: '2026-12-05T10:00:00.000Z' },
      { id: '2', presentationId: 'p', contact: 'a,"b"', consent: true, createdAt: '2026-12-05T11:00:00.000Z' },
    ])
    expect(csv.split('\n')).toEqual([
      'contato,inscrito_em',
      'ana@exemplo.com,2026-12-05T10:00:00.000Z',
      '"a,""b""",2026-12-05T11:00:00.000Z',
    ])
  })
})
