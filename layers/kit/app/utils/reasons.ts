import type { KitRefusal } from '#kit/types/kit'

/** Texto para a UI mostrar quando o kit recusa uma ação (docs/PRODUCT-DECISIONS.md). */
export function kitRefusalText(reason: KitRefusal, capacity: number): string {
  switch (reason) {
    case 'full': return `Seu kit já tem ${capacity} perfumes`
    case 'duplicate': return 'No seu kit'
    case 'not_purchasable': return 'Este perfume ainda não pode entrar no kit'
    case 'unknown_presentation': return 'Não encontramos essa apresentação'
    case 'not_in_kit': return 'Este perfume não está no seu kit'
  }
}
