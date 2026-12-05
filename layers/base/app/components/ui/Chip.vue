<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const props = withDefaults(defineProps<{
  /**
   * Só passe `selected` quando o chip for um toggle (filtro).
   * Chip de resposta rápida (envia e some) não tem estado: deixe undefined.
   */
  selected?: boolean
  to?: RouteLocationRaw
  disabled?: boolean
}>(), {
  selected: undefined,
  to: undefined,
})

defineSlots<{ default?: () => unknown }>()

const NuxtLink = resolveComponent('NuxtLink')
const isToggle = computed(() => props.selected !== undefined)
</script>

<template>
  <component
    :is="to ? NuxtLink : 'button'"
    v-bind="to ? { to } : { type: 'button', disabled }"
    class="chip"
    :class="{ 'chip--selected': selected }"
    :aria-pressed="isToggle && !to ? selected : undefined"
  >
    <Icon
      v-if="selected"
      name="lucide:check"
      class="chip__check"
      aria-hidden="true"
    />
    <slot />
  </component>
</template>

<style scoped>
.chip {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  gap: var(--fg-space-1);
  align-items: center;
  min-height: var(--fg-space-8);
  padding-inline: var(--fg-space-4);
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-medium);
  line-height: var(--fg-line-height-tight);
  color: var(--fg-action-soft-fg);
  text-decoration: none;
  white-space: nowrap;
  background-color: var(--fg-action-soft-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
  transition: background-color var(--fg-duration-fast) var(--fg-ease-standard);
  -webkit-tap-highlight-color: transparent;
}

/* Área de toque ≥44px sem aumentar o chip visualmente */
.chip::before {
  position: absolute;
  inset: calc((var(--fg-tap-target) - var(--fg-space-8)) / -2) 0;
  content: "";
}

.chip:hover:not([disabled]),
.chip--selected {
  background-color: var(--fg-action-soft-bg-hover);
}

.chip--selected {
  font-weight: var(--fg-font-weight-semibold);
}

.chip[disabled] {
  cursor: not-allowed;
  opacity: 0.5;
}

.chip__check {
  font-size: var(--fg-font-size-md);
}
</style>
