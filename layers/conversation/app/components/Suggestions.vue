<script setup lang="ts">
import type { Suggestion } from '#conversation/types/message'

defineProps<{
  items: readonly Suggestion[]
  disabled?: boolean
}>()

const emit = defineEmits<{
  /** `reply` envia o texto; `action` dispara um fluxo (decidido pela página). */
  select: [suggestion: Suggestion]
}>()
</script>

<template>
  <div
    v-if="items.length"
    class="suggestions"
    role="group"
    aria-label="Sugestões de resposta"
  >
    <UiChip
      v-for="item in items"
      :key="item.id"
      :disabled="disabled"
      @click="emit('select', item)"
    >
      {{ item.label }}
    </UiChip>
  </div>
</template>

<style scoped>
/* Mobile: uma linha que rola; desktop: quebra de linha */
.suggestions {
  display: flex;
  gap: var(--fg-space-2);
  padding-block: var(--fg-space-1);
  overflow-x: auto;
  scrollbar-width: none;
}

.suggestions::-webkit-scrollbar {
  display: none;
}

.suggestions > * {
  flex: none;
}

@media (width >= 768px) {
  .suggestions {
    flex-wrap: wrap;
    overflow-x: visible;
  }
}
</style>
