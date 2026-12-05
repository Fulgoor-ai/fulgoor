<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const props = withDefaults(defineProps<{
  /** Nome acessível. Obrigatório: o botão não tem texto visível. */
  label: string
  icon: `lucide:${string}`
  /** ghost = sem fundo (header) · soft = fundo violeta (seta de card) */
  variant?: 'ghost' | 'soft'
  /** Com `to`, renderiza NuxtLink; sem, <button>. */
  to?: RouteLocationRaw
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  /** Contagem exibida no canto (ex.: itens do carrinho). 0 ou ausente esconde. */
  badge?: number
}>(), {
  variant: 'ghost',
  to: undefined,
  type: 'button',
  badge: undefined,
})

const NuxtLink = resolveComponent('NuxtLink')

const hasBadge = computed(() => props.badge !== undefined && props.badge > 0)
const badgeText = computed(() => (props.badge ?? 0) > 99 ? '99+' : String(props.badge))

// A contagem entra no nome acessível; o selo visual é aria-hidden.
const accessibleName = computed(() => {
  if (!hasBadge.value) return props.label
  return `${props.label}, ${props.badge} ${props.badge === 1 ? 'item' : 'itens'}`
})

const bindings = computed(() => props.to !== undefined
  ? { to: props.to }
  : { type: props.type, disabled: props.disabled },
)
</script>

<template>
  <component
    :is="to !== undefined ? NuxtLink : 'button'"
    v-bind="bindings"
    class="icon-button"
    :class="`icon-button--${variant}`"
    :aria-label="accessibleName"
  >
    <UiIcon
      :name="icon"
      class="icon-button__icon"
    />
    <span
      v-if="hasBadge"
      class="icon-button__badge"
      aria-hidden="true"
    >{{ badgeText }}</span>
  </component>
</template>

<style scoped>
.icon-button {
  position: relative;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: var(--fg-tap-target);
  height: var(--fg-tap-target);
  padding: 0;
  color: var(--fg-text-primary);
  text-decoration: none;
  background-color: transparent;
  border: 0;
  border-radius: var(--fg-radius-pill);
  transition:
    background-color var(--fg-duration-fast) var(--fg-ease-standard),
    transform var(--fg-duration-fast) var(--fg-ease-standard);
  -webkit-tap-highlight-color: transparent;
}

.icon-button:active:not([disabled]) {
  transform: scale(0.96);
}

.icon-button[disabled] {
  cursor: not-allowed;
  opacity: 0.5;
}

.icon-button--ghost:hover:not([disabled]) {
  background-color: var(--fg-border-subtle);
}

.icon-button--soft {
  color: var(--fg-action-soft-fg);
  background-color: var(--fg-action-soft-bg);
}

.icon-button--soft:hover:not([disabled]) {
  background-color: var(--fg-action-soft-bg-hover);
}

.icon-button__icon {
  font-size: var(--fg-font-size-xl);
}

.icon-button__badge {
  position: absolute;
  top: var(--fg-space-1);
  right: var(--fg-space-1);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--fg-badge-size);
  height: var(--fg-badge-size);
  padding-inline: var(--fg-space-1);
  font-size: var(--fg-font-size-xs);
  font-weight: var(--fg-font-weight-semibold);
  line-height: var(--fg-line-height-tight);
  color: var(--fg-badge-fg);
  background-color: var(--fg-badge-bg);
  border-radius: var(--fg-radius-pill);
}
</style>
