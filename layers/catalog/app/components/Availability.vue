<script setup lang="ts">
import type { Availability } from '#catalog/types/product'
import { availabilityText } from '../utils/labels'

const props = withDefaults(defineProps<{
  availability: Availability
  /** compact = curto, para cards e listas · detail = com prazo de envio */
  variant?: 'compact' | 'detail'
  /** Painel: inscritos na lista de interesse, para "7 de 20". */
  signups?: number
}>(), {
  variant: 'compact',
  signups: undefined,
})

const icons = {
  ready: 'lucide:package-check',
  on_order: 'lucide:truck',
  interest_list: 'lucide:bell',
  unavailable: 'lucide:ban',
} as const

const text = computed(() => availabilityText(props.availability, props.variant, props.signups))
</script>

<template>
  <p
    class="availability"
    :class="[`availability--${availability.state}`, `availability--${variant}`]"
    :data-state="availability.state"
  >
    <UiIcon
      :name="icons[availability.state]"
      aria-hidden="true"
    />
    <span>{{ text }}</span>
  </p>
</template>

<style scoped>
.availability {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: flex-start;
  margin: 0;
  font-size: var(--fg-font-size-sm);
  line-height: var(--fg-line-height-snug);
  color: var(--fg-text-secondary);
}

.availability--detail {
  font-size: var(--fg-font-size-md);
}

.availability--ready {
  color: var(--fg-text-success);
}

.availability--unavailable {
  color: var(--fg-text-secondary);
}
</style>
