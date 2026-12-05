<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const props = withDefaults(defineProps<{
  /** primary = compromisso (preto) · soft = ação secundária (violeta) · ghost = discreta */
  variant?: 'primary' | 'soft' | 'ghost'
  size?: 'sm' | 'md' | 'lg'
  /** Com `to`, renderiza NuxtLink; sem, <button>. */
  to?: RouteLocationRaw
  type?: 'button' | 'submit' | 'reset'
  block?: boolean
  loading?: boolean
  disabled?: boolean
}>(), {
  variant: 'primary',
  size: 'md',
  to: undefined,
  type: 'button',
})

defineSlots<{
  default?: () => unknown
  leading?: () => unknown
  trailing?: () => unknown
}>()

const NuxtLink = resolveComponent('NuxtLink')

const isLink = computed(() => props.to !== undefined)
const inactive = computed(() => props.disabled || props.loading)

const bindings = computed(() => {
  if (isLink.value) {
    // Link desabilitado não navega: sem href, marcado como aria-disabled.
    return inactive.value
      ? { 'role': 'link', 'aria-disabled': 'true' }
      : { to: props.to }
  }
  return { type: props.type, disabled: inactive.value }
})
</script>

<template>
  <component
    :is="isLink && !inactive ? NuxtLink : (isLink ? 'a' : 'button')"
    v-bind="bindings"
    class="button"
    :class="[
      `button--${variant}`,
      `button--${size}`,
      { 'button--block': block, 'button--loading': loading },
    ]"
    :aria-busy="loading || undefined"
  >
    <span
      v-if="loading"
      class="button__spinner"
      aria-hidden="true"
    />
    <span
      v-if="$slots.leading"
      class="button__icon"
      aria-hidden="true"
    ><slot name="leading" /></span>
    <span class="button__label"><slot /></span>
    <span
      v-if="$slots.trailing"
      class="button__icon"
      aria-hidden="true"
    ><slot name="trailing" /></span>
  </component>
</template>

<style scoped>
.button {
  position: relative;
  display: inline-flex;
  gap: var(--fg-space-2);
  align-items: center;
  justify-content: center;
  font-weight: var(--fg-font-weight-medium);
  line-height: var(--fg-line-height-tight);
  text-decoration: none;
  white-space: nowrap;
  border: 0;
  border-radius: var(--fg-radius-pill);
  transition:
    background-color var(--fg-duration-fast) var(--fg-ease-standard),
    transform var(--fg-duration-fast) var(--fg-ease-standard);
  -webkit-tap-highlight-color: transparent;
}

.button:active:not([disabled], [aria-disabled]) {
  transform: scale(0.98);
}

.button[disabled],
.button[aria-disabled] {
  cursor: not-allowed;
  opacity: 0.5;
}

.button--loading[disabled] {
  cursor: progress;
  opacity: 1;
}

/* Variantes */
.button--primary {
  color: var(--fg-action-primary-fg);
  background-color: var(--fg-action-primary-bg);
}

.button--primary:hover:not([disabled], [aria-disabled]) {
  background-color: var(--fg-action-primary-bg-hover);
}

.button--soft {
  color: var(--fg-action-soft-fg);
  background-color: var(--fg-action-soft-bg);
}

.button--soft:hover:not([disabled], [aria-disabled]) {
  background-color: var(--fg-action-soft-bg-hover);
}

.button--ghost {
  color: var(--fg-text-primary);
  background-color: transparent;
}

.button--ghost:hover:not([disabled], [aria-disabled]) {
  background-color: var(--fg-border-subtle);
}

/* Tamanhos — sm é visualmente menor, mas a área de toque continua ≥44px */
.button--sm {
  min-height: var(--fg-space-8);
  padding-inline: var(--fg-space-4);
  font-size: var(--fg-font-size-sm);
}

.button--sm::before {
  position: absolute;
  inset: calc((var(--fg-tap-target) - var(--fg-space-8)) / -2) 0;
  content: "";
}

.button--md {
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-5);
  font-size: var(--fg-font-size-md);
}

.button--lg {
  min-height: var(--fg-space-12);
  padding-inline: var(--fg-space-6);
  font-size: var(--fg-font-size-md);
}

.button--block {
  display: flex;
  width: 100%;
}

.button__icon {
  display: inline-flex;
  font-size: var(--fg-font-size-xl);
}

/* Loading: mantém a largura do rótulo e sobrepõe o spinner */
.button--loading .button__label,
.button--loading .button__icon {
  visibility: hidden;
}

.button__spinner {
  position: absolute;
  width: 1.1em;
  height: 1.1em;
  border: 2px solid currentcolor;
  border-right-color: transparent;
  border-radius: var(--fg-radius-pill);
  animation: button-spin calc(var(--fg-duration-slow) * 2) linear infinite;
}

@keyframes button-spin {
  to {
    transform: rotate(1turn);
  }
}
</style>
