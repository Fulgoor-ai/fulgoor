<script setup lang="ts">
import type { Accord } from '#catalog/types/product'
import { accordIcons, accordLabels } from '../utils/labels'

defineProps<{
  accords: Accord[]
}>()
</script>

<template>
  <ul
    v-if="accords.length"
    class="accords"
    aria-label="Acordes"
  >
    <li
      v-for="accord in accords"
      :key="accord"
      class="accords__item"
    >
      <span class="accords__icon">
        <UiIcon :name="accordIcons[accord]" />
      </span>
      <span class="accords__label">{{ accordLabels[accord] }}</span>
    </li>
  </ul>
</template>

<style scoped>
.accords {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}

.accords__item {
  display: grid;
  justify-items: center;
  gap: var(--fg-space-1);
  min-width: var(--fg-tap-target);
}

.accords__icon {
  display: grid;
  place-items: center;
  width: var(--fg-tap-target);
  height: var(--fg-tap-target);
  color: var(--fg-text-accent);
  background-color: var(--fg-surface-accent);
  border-radius: var(--fg-radius-pill);
}

.accords__label {
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}
</style>
