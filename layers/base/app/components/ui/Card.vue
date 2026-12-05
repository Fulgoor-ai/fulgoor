<script setup lang="ts">
withDefaults(defineProps<{
  /** glass = dentro da conversa · raised = decisão (branco) · sunken = vazio/placeholder */
  surface?: 'glass' | 'raised' | 'sunken'
  padding?: 'none' | 'sm' | 'md' | 'lg'
  /** Elemento raiz semântico (article para item de lista de produtos, li dentro de ul...) */
  as?: 'div' | 'article' | 'section' | 'li'
  /**
   * Card clicável inteiro. Coloque a ação principal com class="stretched-link"
   * (definida em base.css); ações secundárias ficam acima dela.
   */
  interactive?: boolean
}>(), {
  surface: 'glass',
  padding: 'md',
  as: 'div',
})

defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <component
    :is="as"
    class="card"
    :class="[
      `card--${surface}`,
      `card--pad-${padding}`,
      { 'card--interactive': interactive },
    ]"
  >
    <slot />
  </component>
</template>

<style scoped>
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  color: var(--fg-text-primary);
}

.card--glass {
  background-color: var(--fg-surface-glass);
  backdrop-filter: blur(var(--fg-blur-glass));
  border-radius: var(--fg-radius-lg);
}

.card--raised {
  background-color: var(--fg-surface-raised);
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-sm);
}

.card--sunken {
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-xl);
}

.card--pad-none {
  padding: 0;
}

.card--pad-sm {
  padding: var(--fg-space-3);
}

.card--pad-md {
  padding: var(--fg-space-4);
}

.card--pad-lg {
  padding: var(--fg-space-6);
}

.card--interactive {
  transition:
    transform var(--fg-duration-fast) var(--fg-ease-standard),
    box-shadow var(--fg-duration-fast) var(--fg-ease-standard);
}

.card--interactive:hover {
  box-shadow: var(--fg-shadow-md);
}

.card--interactive:active {
  transform: scale(0.99);
}

/* O foco fica no link esticado; o anel aparece no card inteiro */
.card--interactive:has(.stretched-link:focus-visible) {
  box-shadow: var(--fg-focus-ring);
}
</style>
