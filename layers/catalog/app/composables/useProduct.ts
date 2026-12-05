// Detalhe de um perfume. `slug` pode ser reativo (troca de rota reaproveita o componente).
import type { MaybeRefOrGetter } from 'vue'
import type { Product } from '#catalog/types/product'

export function useProduct(slug: MaybeRefOrGetter<string>) {
  return useFetch<Product>(() => `/api/catalog/products/${encodeURIComponent(toValue(slug))}`, {
    key: `catalog:product:${toValue(slug)}`,
  })
}
