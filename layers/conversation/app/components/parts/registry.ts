// Registro de partes de mensagem. Nasce completo: cada tipo aponta para o arquivo final.
// Tipo novo em `MessagePart` sem entrada aqui quebra o typecheck (`satisfies`).
import { defineAsyncComponent, type Component } from 'vue'
import type { MessagePart } from '#conversation/types/message'
import Text from './Text.vue'

export const partRegistry = {
  // Texto é síncrono: a bolha da pessoa aparece na hora, sem piscar. As partes ricas carregam sob demanda.
  'text': Text,
  'product-carousel': defineAsyncComponent(() => import('./ProductCarousel.vue')),
  'product-comparison': defineAsyncComponent(() => import('./ProductComparison.vue')),
  'suggestions': defineAsyncComponent(() => import('./Suggestions.vue')),
  'mood-picker': defineAsyncComponent(() => import('./MoodPicker.vue')),
} satisfies Record<MessagePart['type'], Component>

/** Componente da parte, ou `undefined` para um tipo que esta versão não conhece. */
export function resolvePart(type: string): Component | undefined {
  return Object.hasOwn(partRegistry, type) ? partRegistry[type as MessagePart['type']] : undefined
}
