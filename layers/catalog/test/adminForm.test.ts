import { describe, expect, it } from 'vitest'
import { formatBRLInput, parseBRL } from '../app/utils/money'
import { emptyForm, parseAdminError, slugify, suggestedSlug, toInput } from '../app/utils/adminForm'

describe('parseBRL', () => {
  it.each([
    ['1.299,90', 129990],
    ['39', 3900],
    ['39,5', 3950],
    ['R$ 39,00', 3900],
    ['1.299', 129900],
    ['39.9', 3990],
    ['0', 0],
  ])('"%s" → %d', (text, cents) => expect(parseBRL(text)).toBe(cents))

  it.each(['', 'abc', '1,2,3', '12,'])('"%s" é ilegível', text => expect(parseBRL(text)).toBeNull())

  it('formatBRLInput é o inverso', () => {
    expect(formatBRLInput(129990)).toBe('1.299,90')
    expect(parseBRL(formatBRLInput(3900))).toBe(3900)
  })
})

describe('toInput', () => {
  it('converte o preço digitado "1.299,90" em 129990 e o resto para o contrato', () => {
    const f = emptyForm()
    f.brand = ' Lattafa '
    f.name = 'Khamrah'
    f.version = ''
    f.notesTop = 'canela, tâmara ,'
    f.sourceUrl = ''
    f.presentations = [{ kind: 'bottle', volumeMl: '100', price: '1.299,90', dispatchDays: '2', interestLotMinimum: '' }]
    const body = toInput(f)
    expect(body.presentations[0]).toEqual({ kind: 'bottle', volumeMl: 100, priceCents: 129990, dispatchDays: 2, interestLotMinimum: null })
    expect(body.brand).toBe('Lattafa')
    expect(body.version).toBeNull()
    expect(body.sourceUrl).toBeNull()
    expect(body.notes.top).toEqual(['canela', 'tâmara'])
  })

  it('imagem totalmente vazia não vai; crédito vazio some', () => {
    const f = emptyForm()
    f.images = [{ url: '', alt: '', credit: '' }, { url: 'https://x/y.webp', alt: 'Frasco', credit: '' }]
    expect(toInput(f).images).toEqual([{ url: 'https://x/y.webp', alt: 'Frasco' }])
  })
})

describe('slug', () => {
  it('sem acento, minúsculo, com hífens', () => {
    expect(slugify('Amber Oud Gold Édition')).toBe('amber-oud-gold-edition')
    expect(suggestedSlug({ brand: 'Al Haramain', name: 'Amber Oud', version: 'Gold' })).toBe('amber-oud-gold')
  })
})

describe('parseAdminError', () => {
  it('validation_error: o campo vem no início da mensagem', () => {
    expect(parseAdminError({ data: { code: 'validation_error', message: 'presentations.0.volumeMl: Volume deve ser maior que zero.' } }))
      .toEqual({ code: 'validation_error', message: 'Volume deve ser maior que zero.', fields: { 'presentations.0.volumeMl': 'Volume deve ser maior que zero.' } })
  })

  it('validation_error sem campo vira erro do formulário', () => {
    expect(parseAdminError({ data: { code: 'validation_error', message: 'Escreva a descrição antes de publicar.' } }).fields).toEqual({})
  })

  it('slug_taken aponta o campo; stale_write é reconhecido', () => {
    expect(parseAdminError({ data: { code: 'slug_taken', message: 'Já existe.' } }).fields).toEqual({ slug: 'Já existe.' })
    expect(parseAdminError({ data: { code: 'stale_write', message: 'x' } }).code).toBe('stale_write')
  })

  it('sem corpo do contrato: erro de rede', () => {
    expect(parseAdminError(new Error('fail')).code).toBe('network')
  })
})
