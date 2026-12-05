// Estado do kit (MIR-66): seleção de apresentações, regras de conveniência e persistência.
// A cotação do backend revalida tudo (preço, capacidade, disponibilidade) antes do pagamento.
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ProductSummary } from '#catalog/types/product'
import type { KitItem, KitResult } from '#kit/types/kit'
import { loadKit, saveKit } from '../utils/kitStorage'

/** Valor do exemplo do contrato, até a MIR-80 decidir. A cotação do backend passa a mandar. */
export const DEFAULT_KIT_CAPACITY = 4

const toItem = (product: ProductSummary, presentationId: string, reason?: string): KitItem => ({
  presentationId,
  slug: product.slug,
  brand: product.brand,
  name: product.name,
  image: product.image,
  ...(reason ? { reason } : {}),
})

/** Só pronta entrega e encomenda confirmada podem ser compradas. */
function check(product: ProductSummary, presentationId: string): KitResult {
  const presentation = product.presentations.find(p => p.id === presentationId)
  if (!presentation) return { ok: false, reason: 'unknown_presentation' }
  const { state } = presentation.availability
  if (state !== 'ready' && state !== 'on_order') return { ok: false, reason: 'not_purchasable' }
  return { ok: true }
}

export const useKitStore = defineStore('kit', () => {
  const items = ref<KitItem[]>([])
  const capacity = ref(DEFAULT_KIT_CAPACITY)
  const hydrated = ref(false)

  const count = computed(() => items.value.length)
  const isFull = computed(() => count.value >= capacity.value)
  const remaining = computed(() => Math.max(0, capacity.value - count.value))

  const has = (slug: string) => items.value.some(item => item.slug === slug)

  /** Restaura do aparelho depois da hidratação (o servidor renderiza o kit vazio). */
  function hydrate() {
    if (hydrated.value) return
    const saved = loadKit()
    // O que já está em memória ganha; sem duplicado e dentro da capacidade.
    const merged = [...items.value]
    for (const item of saved) {
      if (merged.length >= capacity.value) break
      if (!merged.some(m => m.slug === item.slug)) merged.push(item)
    }
    items.value = merged
    hydrated.value = true
  }

  /** Nunca grava antes de restaurar: senão um `add` cedo apagaria o kit salvo no aparelho. */
  function persist() {
    hydrate()
    saveKit(items.value)
  }

  /** O limite vem da cotação do backend. Não remove itens se o novo limite for menor. */
  function setCapacity(value: number) {
    if (Number.isInteger(value) && value > 0) capacity.value = value
  }

  function add(product: ProductSummary, presentationId: string, reason?: string): KitResult {
    if (has(product.slug)) return { ok: false, reason: 'duplicate' }
    if (isFull.value) return { ok: false, reason: 'full' }
    const checked = check(product, presentationId)
    if (!checked.ok) return checked
    items.value.push(toItem(product, presentationId, reason))
    persist()
    return { ok: true }
  }

  function remove(slug: string) {
    hydrate()
    if (!has(slug)) return
    items.value = items.value.filter(item => item.slug !== slug)
    persist()
  }

  /** Troca um perfume do kit por outro, na mesma posição. */
  function swap(oldSlug: string, product: ProductSummary, presentationId: string): KitResult {
    hydrate()
    const index = items.value.findIndex(item => item.slug === oldSlug)
    if (index === -1) return { ok: false, reason: 'not_in_kit' }
    if (product.slug !== oldSlug && has(product.slug)) return { ok: false, reason: 'duplicate' }
    const checked = check(product, presentationId)
    if (!checked.ok) return checked
    items.value[index] = toItem(product, presentationId)
    persist()
    return { ok: true }
  }

  /** Desfazer uma remoção: devolve o item à posição em que estava. */
  function restore(item: KitItem, index: number): KitResult {
    hydrate()
    if (has(item.slug)) return { ok: false, reason: 'duplicate' }
    if (isFull.value) return { ok: false, reason: 'full' }
    items.value.splice(Math.min(Math.max(index, 0), items.value.length), 0, item)
    persist()
    return { ok: true }
  }

  function clear() {
    hydrate()
    items.value = []
    persist()
  }

  return { items, capacity, hydrated, count, isFull, remaining, has, hydrate, setCapacity, add, remove, swap, restore, clear }
})
