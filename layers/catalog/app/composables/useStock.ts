// Estoque de uma apresentação no painel (MIR-90). Não calcula saldo: guarda o que a API devolve
// e busca de novo depois de cada gravação.
import type { Availability } from '#catalog/types/product'
import type { AdminProduct, StockAdjustmentInput, StockHistoryEntry, StockLotInput } from '#catalog/types/admin'
import { parseAdminError, type AdminApiError } from '../utils/adminForm'

export function useStock(productId: MaybeRefOrGetter<string>, presentationId: MaybeRefOrGetter<string>) {
  const stock = ref<{ quantity: number, availability: Availability } | null>(null)
  const history = ref<StockHistoryEntry[]>([])
  const loadError = ref('')
  const loading = ref(false)

  async function refresh() {
    loading.value = true
    loadError.value = ''
    try {
      const [product, entries] = await Promise.all([
        $fetch<AdminProduct>(`/api/admin/products/${toValue(productId)}`),
        $fetch<{ items: StockHistoryEntry[] }>(`/api/admin/presentations/${toValue(presentationId)}/stock-history`),
      ])
      const presentation = product.presentations.find(p => p.id === toValue(presentationId))
      stock.value = presentation ? { quantity: presentation.stockQuantity, availability: presentation.availability } : null
      history.value = entries.items
    }
    catch (err) {
      loadError.value = parseAdminError(err).message
    }
    finally {
      loading.value = false
    }
  }

  /** `null` = gravou (saldo e histórico já atualizados). Senão, o erro da API. */
  async function send(path: string, body: StockLotInput | StockAdjustmentInput): Promise<AdminApiError | null> {
    try {
      await $fetch(`/api/admin/presentations/${toValue(presentationId)}/${path}`, { method: 'POST', body })
    }
    catch (err) {
      const error = parseAdminError(err)
      // Saldo atual junto do erro (ex.: ajuste além do saldo).
      if (error.code === 'insufficient_stock') await refresh()
      return error
    }
    await refresh()
    return null
  }

  return {
    stock,
    history,
    loadError,
    loading,
    refresh,
    receiveLot: (input: StockLotInput) => send('lots', input),
    adjust: (input: StockAdjustmentInput) => send('adjustments', input),
  }
}
