// MIR-78: contraste dos textos sobre as superfícies reais, calculado a partir de tokens.css.
// O vidro (rgb com alpha) é composto sobre o ponto mais escuro do gradiente (mist-300).
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('../app/assets/css/tokens.css', import.meta.url)), 'utf8')

const hex = (name: string): [number, number, number] => {
  const m = new RegExp(`--fg-color-${name}:\\s*#([0-9a-f]{6})`, 'i').exec(css)
  if (!m) throw new Error(`token --fg-color-${name} não encontrado`)
  const n = m[1]!
  return [0, 2, 4].map(i => Number.parseInt(n.slice(i, i + 2), 16)) as [number, number, number]
}

const luminance = ([r, g, b]: number[]) => {
  const f = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : (((v / 255) + 0.055) / 1.055) ** 2.4)
  return 0.2126 * f(r!) + 0.7152 * f(g!) + 0.0722 * f(b!)
}
const ratio = (a: number[], b: number[]) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}
const over = (fg: number[], alpha: number, bg: number[]) => fg.map((v, i) => Math.round(v * alpha + bg[i]! * (1 - alpha)))

const surfaces: Record<string, number[]> = {
  'branco': hex('neutral-0'),
  'sunken': hex('neutral-150'),
  'chip': hex('violet-200'),
  'bolha do usuário': hex('violet-300'),
  'gradiente (topo)': hex('mist-300'),
  'vidro sobre o topo': over(hex('mist-200'), 0.72, hex('mist-300')),
  'vidro sobre a base': over(hex('mist-200'), 0.72, hex('fog-100')),
}

describe('contraste de texto (≥ 4.5:1)', () => {
  const texts: Record<string, number[]> = {
    primary: hex('neutral-800'),
    secondary: hex('neutral-600'),
    muted: hex('neutral-500'),
    accent: hex('violet-700'),
    success: hex('green-700'),
    danger: hex('red-600'),
  }
  for (const [tn, t] of Object.entries(texts)) {
    for (const [sn, s] of Object.entries(surfaces)) {
      it(`${tn} sobre ${sn}`, () => {
        expect(ratio(t, s)).toBeGreaterThanOrEqual(4.5)
      })
    }
  }
})
