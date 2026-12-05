#!/usr/bin/env node
// Regra de dependência entre contextos (ver .claude/skills/nuxt-architecture):
//   app → conversation → kit → catalog → base
// Como o Nuxt auto-importa entre layers, a fronteira é verificada pelo nome:
// cada contexto não pode referenciar componentes, composables, stores ou aliases
// de contextos à sua esquerda.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const root = new URL('..', import.meta.url).pathname

const forbidden = {
  base: ['Catalog', 'Kit', 'Conversation'],
  catalog: ['Kit', 'Conversation'],
  kit: ['Conversation'],
  conversation: [],
}

const patternFor = names => new RegExp(
  names.flatMap(n => [
    `\\b${n}[A-Z]\\w*`, // <CatalogProductCard>
    `\\buse${n}\\w*`, // useKitStore, useConversation
    `#${n.toLowerCase()}\\b`, // import from '#kit/...'
    `layers/${n.toLowerCase()}\\b`, // import relativo para outra layer
  ]).join('|'),
)

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry.startsWith('.')) continue
    const path = join(dir, entry)
    if (statSync(path).isDirectory()) yield* walk(path)
    else if (/\.(vue|ts|mts|js|mjs)$/.test(entry)) yield path
  }
}

const violations = []
for (const [ctx, names] of Object.entries(forbidden)) {
  if (!names.length) continue
  const re = patternFor(names)
  for (const file of walk(join(root, 'layers', ctx))) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      const match = line.match(re)
      if (match) violations.push(`${relative(root, file)}:${i + 1}  "${match[0]}" (${ctx} não pode depender disso)`)
    })
  }
}

if (violations.length) {
  console.error('Violação de fronteira entre contextos:\n' + violations.map(v => '  ' + v).join('\n'))
  process.exit(1)
}
console.log('Fronteiras entre contextos: ok')
