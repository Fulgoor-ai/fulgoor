import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { AdminProduct } from '#catalog/types/admin'
import List from './index.vue'

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 5))
  }
}

const base = {
  version: null, description: 'x', notes: { top: [], heart: [], base: [] },
  profile: { sweetness: 0, freshness: 0, intensity: 0, longevity: 0 }, accords: [], occasions: [],
  sourceUrl: null, images: [], abParticipation: 'both', updatedAt: '2026-12-05T10:00:00.000Z',
} as const
const pres = (id: string, availability: AdminProduct['presentations'][number]['availability']) =>
  ({ id, kind: 'decant', volumeMl: 5, priceCents: 3900, dispatchDays: 1, interestLotMinimum: null, stockQuantity: 0, availability })

registerEndpoint('/api/admin/products', () => ({
  items: [
    { ...base, id: 'a', slug: 'khamrah', brand: 'Lattafa', name: 'Khamrah', version: 'Eau de Parfum', status: 'published', presentations: [pres('a1', { state: 'ready', dispatchDays: 1, lowStock: false })] },
    { ...base, id: 'b', slug: 'asad', brand: 'Lattafa', name: 'Asad', status: 'draft', presentations: [pres('b1', { state: 'unavailable' })] },
    { ...base, id: 'c', slug: 'yara', brand: 'Lattafa', name: 'Yara', status: 'inactive', presentations: [pres('c1', { state: 'interest_list', lotMinimum: 6 })] },
  ],
}))

afterEach(() => {
  clearNuxtData()
  document.body.innerHTML = ''
})

async function open() {
  const w = await mountSuspended(List, { route: '/admin', attachTo: document.body })
  await until(() => w.findAll('.item').length > 0)
  return w
}

describe('/admin (lista)', () => {
  it('mostra status por texto e a disponibilidade de cada apresentação', async () => {
    const w = await open()
    expect(w.findAll('.item')).toHaveLength(3)
    const texts = w.findAll('.status').map(s => s.text())
    expect(texts).toEqual(['Publicado', 'Rascunho', 'Inativo'])
    expect(w.text()).toContain('Pronta entrega')
    expect(w.text()).toContain('Indisponível')
    expect(w.text()).toContain('Lista de interesse')
    expect(w.get('.item__link').attributes('href')).toBe('/admin/perfumes/a')
  })

  it('filtra por status e busca por nome sem acento', async () => {
    const w = await open()
    await w.get('select').setValue('draft')
    expect(w.findAll('.item')).toHaveLength(1)
    expect(w.text()).toContain('Asad')

    await w.get('select').setValue('all')
    await w.get('input[type="search"]').setValue('KHÁMRAH')
    expect(w.findAll('.item')).toHaveLength(1)
    expect(w.text()).toContain('Khamrah')

    await w.get('input[type="search"]').setValue('inexistente')
    expect(w.text()).toContain('Nenhum perfume encontrado')
  })

  it('a ação de novo perfume é um link', async () => {
    const w = await open()
    const link = w.findAll('a').find(a => a.text() === 'Novo perfume')!
    expect(link.attributes('href')).toBe('/admin/perfumes/novo')
  })
})
