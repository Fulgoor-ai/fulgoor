// Lista de perfumes publicados da variante do visitante. Chave estável: o mesmo
// `useFetch` em duas telas compartilha o resultado.
import type { ProductList } from '#catalog/types/product'

export function useProducts() {
  return useFetch<ProductList>('/api/catalog/products', { key: 'catalog:products' })
}
