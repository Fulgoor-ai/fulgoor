// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { _resetFocusReturn, rememberOpener, restoreOpener } from './focusReturn'

afterEach(() => {
  document.body.innerHTML = ''
  _resetFocusReturn()
})

const card = (key: string) => `<article data-focus-return="${key}"><button id="${key}">abrir</button></article>`

describe('foco ao voltar', () => {
  it('devolve o foco ao botão do card que abriu o perfume', () => {
    document.body.innerHTML = card('product:khamrah') + card('product:asad')
    const opener = document.getElementById('product:asad')!
    opener.focus()
    rememberOpener('/conversa/1')

    // abre o detalhe: a conversa sai da tela e volta depois
    document.body.innerHTML = '<main>detalhe</main>'
    document.body.innerHTML = card('product:khamrah') + card('product:asad')
    restoreOpener('/conversa/1')
    expect(document.activeElement).toBe(document.getElementById('product:asad'))
  })

  it('não mexe no foco se a rota de chegada não é a de saída', () => {
    document.body.innerHTML = card('product:khamrah')
    document.getElementById('product:khamrah')!.focus()
    rememberOpener('/conversa/1')
    document.getElementById('product:khamrah')!.blur()
    restoreOpener('/outra')
    expect(document.activeElement).not.toBe(document.getElementById('product:khamrah'))
  })

  it('sem marca no elemento focado, não guarda nada', () => {
    document.body.innerHTML = '<button id="x">x</button>'
    document.getElementById('x')!.focus()
    rememberOpener('/conversa/1')
    document.getElementById('x')!.blur()
    restoreOpener('/conversa/1')
    expect(document.activeElement).not.toBe(document.getElementById('x'))
  })

  it('se a tela carrega aos poucos, espera o card aparecer', async () => {
    document.body.innerHTML = card('product:khamrah')
    document.getElementById('product:khamrah')!.focus()
    rememberOpener('/conversa/1')
    document.body.innerHTML = ''
    restoreOpener('/conversa/1')
    await new Promise(r => setTimeout(r, 40))
    document.body.innerHTML = card('product:khamrah')
    await new Promise(r => setTimeout(r, 80))
    expect(document.activeElement).toBe(document.getElementById('product:khamrah'))
  })
})
