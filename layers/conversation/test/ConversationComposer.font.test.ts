import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// happy-dom não calcula estilos de tokens. O contrato fica no CSS:
// a fonte do textarea é max(1rem, …), ou seja, nunca abaixo de 16px
// em nenhuma faixa (não há media query sobrescrevendo).
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const composer = read('../app/components/Composer.vue')
const tokens = read('../../base/app/assets/css/tokens.css')

describe('ConversationComposer: fonte do textarea', () => {
  it('usa o token com piso de 1rem (16px)', () => {
    expect(tokens).toMatch(/--fg-composer-font-size: max\(1rem, var\(--fg-font-size-md\)\);/)
    expect(composer).toMatch(/font-size: var\(--fg-composer-font-size\);/)
  })

  it('nenhuma media query troca a fonte do textarea', () => {
    expect(composer).not.toMatch(/@media/)
  })
})
