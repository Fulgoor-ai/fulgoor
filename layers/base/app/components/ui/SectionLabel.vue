<script setup lang="ts">
withDefaults(defineProps<{
  /** Nível semântico. O visual é o mesmo em qualquer nível. */
  as?: 'h2' | 'h3' | 'p'
}>(), {
  as: 'h2',
})

defineSlots<{ default?: () => unknown }>()
</script>

<template>
  <component
    :is="as"
    class="section-label"
  >
    <slot />
  </component>
</template>

<style scoped>
.section-label {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  line-height: var(--fg-line-height-tight);
  color: var(--fg-text-secondary);
  letter-spacing: var(--fg-letter-spacing-caps);
  text-transform: uppercase;
}
</style>
