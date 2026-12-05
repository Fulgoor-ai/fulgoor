// Adicionar ao kit com feedback (MIR-76). Quem chama (conversa ou detalhe) só passa o perfume
// e a apresentação escolhida; aqui ficam as regras de conveniência e o aviso.
import type { ProductSummary } from '#catalog/types/product'
import type { KitRefusal, KitResult } from '#kit/types/kit'
import { useKitStore } from '../stores/kit'
import { kitRefusalText } from '../utils/reasons'

export function useAddToKit() {
  const kit = useKitStore()
  const toast = useToast()

  const viewKit = { label: 'Ver kit', onClick: () => void navigateTo('/kit') }

  function refuse(reason: KitRefusal) {
    toast.show({ message: kitRefusalText(reason, kit.capacity), actions: reason === 'full' ? [viewKit] : [] })
  }

  /** Antes de abrir a escolha: com o kit cheio, explica o motivo em vez de abrir. */
  function canChoose(product: ProductSummary): boolean {
    if (kit.has(product.slug)) return false
    if (kit.isFull) {
      refuse('full')
      return false
    }
    return true
  }

  function add(product: ProductSummary, presentationId: string): KitResult {
    const result = kit.add(product, presentationId)
    if (!result.ok) {
      refuse(result.reason)
      return result
    }
    const presentation = product.presentations.find(p => p.id === presentationId)
    const what = presentation ? `${product.name} · Decant de ${presentation.volumeMl} ml` : product.name
    toast.show({
      message: 'Adicionado ao kit',
      detail: `${what} · ${kit.count} de ${kit.capacity}`,
      icon: 'lucide:circle-check',
      actions: [viewKit, { label: 'Desfazer', onClick: () => kit.remove(product.slug) }],
    })
    return result
  }

  return { has: kit.has, isFull: computed(() => kit.isFull), canChoose, add }
}
