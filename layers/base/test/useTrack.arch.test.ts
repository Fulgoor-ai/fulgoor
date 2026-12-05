// MIR-114: só `useTrack` conhece `/api/events`.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const root = fileURLToPath(new URL('../../..', import.meta.url))
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    if (['node_modules', '.nuxt', '.output', '.git', 'test'].includes(n)) return []
    const p = join(dir, n)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })

describe('arquitetura de eventos', () => {
  it('só useTrack.ts menciona /api/events', () => {
    const hits = [...walk(join(root, 'app')), ...walk(join(root, 'layers'))]
      .filter(f => /\.(ts|vue)$/.test(f) && !/\.test\.ts$/.test(f))
      .filter(f => readFileSync(f, 'utf8').includes('/api/events'))
      .map(f => relative(root, f))
    expect(hits).toEqual(['layers/base/app/composables/useTrack.ts'])
  })
})
