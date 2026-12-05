<script setup lang="ts">
import type { Occasion } from '#catalog/types/product'
import { occasionIcons, occasionLabels } from '../utils/labels'

defineProps<{
  occasions: Occasion[]
}>()
</script>

<template>
  <ul
    v-if="occasions.length"
    class="occasion"
    aria-label="Quando usar"
  >
    <li
      v-for="occasion in occasions"
      :key="occasion"
      class="occasion__item"
    >
      <UiIcon :name="occasionIcons[occasion]" />
      <span>{{ occasionLabels[occasion] }}</span>
    </li>
  </ul>
</template>

<style scoped>
.occasion {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.occasion__item {
  display: inline-flex;
  gap: var(--fg-space-2);
  align-items: center;
  padding: var(--fg-space-1) var(--fg-space-3);
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-pill);
}
</style>
