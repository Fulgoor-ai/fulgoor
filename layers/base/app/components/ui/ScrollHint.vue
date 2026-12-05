<script setup lang="ts">
/**
 * Seta sobre a borda de uma lista que rola, avisando que há mais. Fica dentro de um
 * contêiner `position: relative` (use `.scroll-wrap`). Decorativa para leitor de tela:
 * quem navega por teclado/leitor já percorre os itens.
 */
defineProps<{
  moreStart?: boolean
  moreEnd?: boolean
}>()

const emit = defineEmits<{ page: [direction: 1 | -1] }>()
</script>

<template>
  <button
    v-if="moreStart"
    type="button"
    class="hint hint--start"
    tabindex="-1"
    aria-hidden="true"
    @click="emit('page', -1)"
  >
    <UiIcon name="lucide:chevron-left" />
  </button>
  <button
    v-if="moreEnd"
    type="button"
    class="hint hint--end"
    tabindex="-1"
    aria-hidden="true"
    @click="emit('page', 1)"
  >
    <UiIcon name="lucide:chevron-right" />
  </button>
</template>

<style scoped>
.hint {
  position: absolute;
  inset-block: 0;
  display: grid;
  place-items: center;
  width: var(--fg-space-8);
  padding: 0;
  margin-block: auto;
  font-size: var(--fg-font-size-md);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-raised);
  border: var(--fg-border-width-thin) solid var(--fg-border-subtle);
  border-radius: var(--fg-radius-pill);
  box-shadow: var(--fg-shadow-md);
  height: var(--fg-space-8);
}

.hint--start {
  inset-inline-start: 0;
}

.hint--end {
  inset-inline-end: 0;
}
</style>
