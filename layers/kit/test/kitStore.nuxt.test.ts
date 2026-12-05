import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { exampleProducts } from '#catalog/examples/products'
import type { ProductSummary } from '#catalog/types/product'
import { DEFAULT_KIT_CAPACITY, useKitStore } from '../app/stores/kit'
import { KIT_STORAGE_KEY, KIT_STORAGE_VERSION } from '../app/utils/kitStorage'
import { kitRefusalText } from '../app/utils/reasons'

const summary = (slug: string): ProductSummary => {
  const p = exampleProducts.find(x => x.slug === slug)!
  return {
    id: p.id,
    slug: p.slug,
    brand: p.brand,
    name: p.name,
    image: p.images[0] ?? null,
    fromPriceCents: Math.min(...p.presentations.map(x => x.priceCents)),
    availability: p.presentations[0]!.availability,
    presentations: p.presentations,
  }
}
const decant = (slug: string) => summary(slug).presentations[0]!.id

const khamrah = summary('khamrah')
const asad = summary('asad')
const hawas = summary('hawas-ice')
const yara = summary('yara')
const amber = summary('amber-oud-gold') // encomenda: pode entrar
const ameer = summary('ameer-al-oudh-intense-oud-edicao-inverno') // lista de interesse
const badee = summary('badee-al-oud') // indisponível

const add = (store: ReturnType<typeof useKitStore>, p: ProductSummary) => store.add(p, p.presentations[0]!.id)

beforeEach(() => {
  localStorage.clear()
  setActivePinia(createPinia())
})

describe('useKitStore', () => {
  it('começa vazio, com a capacidade do exemplo do contrato', () => {
    const store = useKitStore()
    expect(store.count).toBe(0)
    expect(store.isFull).toBe(false)
    expect(store.remaining).toBe(DEFAULT_KIT_CAPACITY)
  })

  it('adiciona uma apresentação e guarda só o que exibe (sem preço nem disponibilidade)', () => {
    const store = useKitStore()
    expect(store.add(khamrah, decant('khamrah'))).toEqual({ ok: true })
    expect(store.has('khamrah')).toBe(true)
    expect(store.count).toBe(1)
    expect(store.items[0]).toEqual({
      presentationId: decant('khamrah'),
      slug: 'khamrah',
      brand: 'Lattafa',
      name: 'Khamrah',
      image: khamrah.image,
    })
    expect(JSON.stringify(store.items)).not.toMatch(/price|availability/i)
  })

  it('não repete o mesmo perfume, nem com outra apresentação', () => {
    const store = useKitStore()
    add(store, khamrah)
    expect(add(store, khamrah)).toEqual({ ok: false, reason: 'duplicate' })
    expect(store.add(khamrah, khamrah.presentations[1]!.id)).toEqual({ ok: false, reason: 'duplicate' })
    expect(store.count).toBe(1)
  })

  it('kit cheio recusa e diz o motivo', () => {
    const store = useKitStore()
    for (const p of [khamrah, asad, hawas, yara]) expect(add(store, p)).toEqual({ ok: true })
    expect(store.isFull).toBe(true)
    expect(store.remaining).toBe(0)
    expect(add(store, amber)).toEqual({ ok: false, reason: 'full' })
    expect(store.count).toBe(4)
    expect(kitRefusalText('full', store.capacity)).toBe('Seu kit já tem 4 perfumes')
  })

  it('a capacidade vem da cotação: setCapacity muda o limite', () => {
    const store = useKitStore()
    store.setCapacity(2)
    add(store, khamrah)
    add(store, asad)
    expect(add(store, hawas)).toEqual({ ok: false, reason: 'full' })
    store.setCapacity(0) // inválido: ignora
    store.setCapacity(1.5)
    expect(store.capacity).toBe(2)
  })

  it('apresentação desconhecida e perfume que não pode ser comprado são recusados', () => {
    const store = useKitStore()
    expect(store.add(khamrah, 'pre_inexistente')).toEqual({ ok: false, reason: 'unknown_presentation' })
    expect(add(store, ameer)).toEqual({ ok: false, reason: 'not_purchasable' })
    expect(add(store, badee)).toEqual({ ok: false, reason: 'not_purchasable' })
    expect(add(store, amber)).toEqual({ ok: true }) // encomenda confirmada entra
    expect(store.count).toBe(1)
  })

  it('remove e limpa', () => {
    const store = useKitStore()
    add(store, khamrah)
    add(store, asad)
    store.remove('khamrah')
    expect(store.items.map(i => i.slug)).toEqual(['asad'])
    store.remove('nao-existe')
    expect(store.count).toBe(1)
    store.clear()
    expect(store.count).toBe(0)
  })

  it('guarda o motivo da recomendação, mas nunca preço', () => {
    const store = useKitStore()
    store.add(khamrah, decant('khamrah'), 'Doce e quente, como você pediu')
    expect(store.items[0]!.reason).toBe('Doce e quente, como você pediu')
    expect(JSON.stringify(store.items)).not.toMatch(/price|availability/i)
    const reloaded = (setActivePinia(createPinia()), useKitStore())
    reloaded.hydrate()
    expect(reloaded.items[0]!.reason).toBe('Doce e quente, como você pediu')
  })

  describe('restore (desfazer remoção)', () => {
    it('devolve o item à posição original', () => {
      const store = useKitStore()
      add(store, khamrah)
      add(store, asad)
      add(store, hawas)
      const item = store.items[1]!
      store.remove('asad')
      expect(store.restore(item, 1)).toEqual({ ok: true })
      expect(store.items.map(i => i.slug)).toEqual(['khamrah', 'asad', 'hawas-ice'])
    })

    it('recusa duplicado e kit cheio', () => {
      const store = useKitStore()
      add(store, khamrah)
      const item = store.items[0]!
      expect(store.restore(item, 0)).toEqual({ ok: false, reason: 'duplicate' })
      for (const p of [asad, hawas, yara]) add(store, p)
      store.remove('khamrah')
      add(store, amber)
      expect(store.restore(item, 0)).toEqual({ ok: false, reason: 'full' })
    })
  })

  describe('swap', () => {
    it('troca na mesma posição', () => {
      const store = useKitStore()
      add(store, khamrah)
      add(store, asad)
      add(store, hawas)
      expect(store.swap('asad', yara, decant('yara'))).toEqual({ ok: true })
      expect(store.items.map(i => i.slug)).toEqual(['khamrah', 'yara', 'hawas-ice'])
    })

    it('recusa quando o antigo não está no kit, o novo já está ou não pode ser comprado', () => {
      const store = useKitStore()
      add(store, khamrah)
      add(store, asad)
      expect(store.swap('yara', hawas, decant('hawas-ice'))).toEqual({ ok: false, reason: 'not_in_kit' })
      expect(store.swap('khamrah', asad, decant('asad'))).toEqual({ ok: false, reason: 'duplicate' })
      expect(store.swap('khamrah', badee, decant('badee-al-oud'))).toEqual({ ok: false, reason: 'not_purchasable' })
      expect(store.items.map(i => i.slug)).toEqual(['khamrah', 'asad'])
    })

    it('com o kit cheio ainda troca (a contagem não muda)', () => {
      const store = useKitStore()
      for (const p of [khamrah, asad, hawas, yara]) add(store, p)
      expect(store.swap('yara', amber, decant('amber-oud-gold'))).toEqual({ ok: true })
      expect(store.count).toBe(4)
    })

    it('trocar pelo mesmo perfume (outra apresentação) é permitido', () => {
      const store = useKitStore()
      add(store, khamrah)
      expect(store.swap('khamrah', khamrah, khamrah.presentations[1]!.id)).toEqual({ ok: true })
      expect(store.items[0]!.presentationId).toBe(khamrah.presentations[1]!.id)
    })
  })
})

describe('persistência no aparelho', () => {
  const fresh = () => {
    setActivePinia(createPinia())
    return useKitStore()
  }
  const put = (value: unknown) => localStorage.setItem(KIT_STORAGE_KEY, typeof value === 'string' ? value : JSON.stringify(value))

  it('recarregar a página mantém o kit', () => {
    const store = useKitStore()
    add(store, khamrah)
    add(store, asad)

    const reloaded = fresh()
    expect(reloaded.count).toBe(0) // servidor/primeira pintura: vazio
    reloaded.hydrate()
    expect(reloaded.items.map(i => i.slug)).toEqual(['khamrah', 'asad'])
    expect(reloaded.hydrated).toBe(true)
  })

  it('o que fica no aparelho é versionado e sem preço', () => {
    const store = useKitStore()
    add(store, khamrah)
    const raw = localStorage.getItem(KIT_STORAGE_KEY)!
    expect(JSON.parse(raw).version).toBe(KIT_STORAGE_VERSION)
    expect(raw).not.toMatch(/price|availability/i)
  })

  it('remover e limpar também persistem', () => {
    const store = useKitStore()
    add(store, khamrah)
    store.remove('khamrah')
    const reloaded = fresh()
    reloaded.hydrate()
    expect(reloaded.count).toBe(0)
  })

  it('JSON corrompido é descartado sem quebrar', () => {
    put('{não é json')
    const store = fresh()
    expect(() => store.hydrate()).not.toThrow()
    expect(store.count).toBe(0)
    expect(localStorage.getItem(KIT_STORAGE_KEY)).toBeNull()
  })

  it('versão antiga ou formato desconhecido é descartado', () => {
    put({ version: 0, items: [{ presentationId: 'x', slug: 'x', brand: 'b', name: 'n', image: null }] })
    const store = fresh()
    store.hydrate()
    expect(store.count).toBe(0)
  })

  it('itens inválidos saem e os bons ficam; campos extras (ex.: preço antigo) não entram', () => {
    put({
      version: KIT_STORAGE_VERSION,
      items: [
        { presentationId: 'pre_a', slug: 'a', brand: 'Marca', name: 'A', image: null, priceCents: 1 },
        { slug: 'quebrado' },
        42,
      ],
    })
    const store = fresh()
    store.hydrate()
    expect(store.items).toEqual([{ presentationId: 'pre_a', slug: 'a', brand: 'Marca', name: 'A', image: null }])
  })

  it('respeita a capacidade e não duplica ao restaurar', () => {
    const item = (n: number) => ({ presentationId: `pre_${n}`, slug: `p${n}`, brand: 'M', name: `P${n}`, image: null })
    put({ version: KIT_STORAGE_VERSION, items: [item(1), item(1), item(2), item(3), item(4), item(5)] })
    const store = fresh()
    store.hydrate()
    expect(store.items.map(i => i.slug)).toEqual(['p1', 'p2', 'p3', 'p4'])
  })

  it('o que já estava em memória antes de hidratar ganha', () => {
    put({ version: KIT_STORAGE_VERSION, items: [{ presentationId: decant('asad'), slug: 'asad', brand: 'Lattafa', name: 'Asad', image: null }] })
    const store = fresh()
    add(store, khamrah)
    store.hydrate()
    expect(store.items.map(i => i.slug)).toEqual(['khamrah', 'asad'])
  })

  it('limpar ou remover antes de hidratar age sobre o kit salvo (nada ressuscita)', () => {
    const saved = [
      { presentationId: decant('asad'), slug: 'asad', brand: 'Lattafa', name: 'Asad', image: null },
      { presentationId: decant('yara'), slug: 'yara', brand: 'Lattafa', name: 'Yara', image: null },
    ]
    put({ version: KIT_STORAGE_VERSION, items: saved })
    const a = fresh()
    a.remove('asad')
    expect(fresh().hydrate).toBeTypeOf('function')
    const b = fresh()
    b.hydrate()
    expect(b.items.map(i => i.slug)).toEqual(['yara'])

    const c = fresh()
    c.clear()
    const d = fresh()
    d.hydrate()
    expect(d.count).toBe(0)
  })

  it('hidratar duas vezes não repete', () => {
    const store = useKitStore()
    add(store, khamrah)
    const reloaded = fresh()
    reloaded.hydrate()
    reloaded.hydrate()
    expect(reloaded.count).toBe(1)
  })
})
