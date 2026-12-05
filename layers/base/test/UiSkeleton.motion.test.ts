import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// happy-dom não aplica media queries nem animações. Este teste garante o
// contrato no CSS: o brilho usa a duração dos tokens, e os tokens vão a zero
// em prefers-reduced-motion.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8')
const skeleton = read('../app/components/ui/Skeleton.vue')
const tokens = read('../app/assets/css/tokens.css')

describe('UiSkeleton e prefers-reduced-motion', () => {
  it('a animação usa a duração do token, não ms crus', () => {
    expect(skeleton).toMatch(/animation: skeleton-shimmer var\(--fg-skeleton-duration\)/)
    expect(tokens).toMatch(/--fg-skeleton-duration: calc\(var\(--fg-duration-slow\)/)
  })

  it('os tokens de duração zeram com reduced motion e o componente desliga a animação', () => {
    const reduced = tokens.slice(tokens.indexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduced).toMatch(/--fg-duration-slow: 0ms/)
    expect(skeleton).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.skeleton\s*\{\s*animation: none;/)
  })
})
