import { describe, expect, it } from 'vitest'
import { accordSchema, occasionSchema } from '#catalog/schemas/product'
import { accordIcons, accordLabels, levelText, occasionIcons, occasionLabels } from '../app/utils/labels'

describe('labels', () => {
  it('todo acorde e toda ocasião do contrato têm rótulo e ícone em português', () => {
    for (const a of accordSchema.options) {
      expect(accordLabels[a], a).toBeTruthy()
      expect(accordIcons[a], a).toMatch(/^lucide:/)
    }
    for (const o of occasionSchema.options) {
      expect(occasionLabels[o], o).toBeTruthy()
      expect(occasionIcons[o], o).toMatch(/^lucide:/)
    }
  })

  it.each([[0, 'baixa'], [0.33, 'baixa'], [0.34, 'média'], [0.66, 'média'], [0.67, 'alta'], [1, 'alta']])('%s → %s', (v, text) => {
    expect(levelText(v)).toBe(text)
  })
})
