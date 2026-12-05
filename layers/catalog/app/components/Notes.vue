<script setup lang="ts">
import type { SensoryProfile } from '#catalog/types/product'
import { levelText, sensoryLabels } from '../utils/labels'

defineProps<{
  profile: SensoryProfile
}>()

const dimensions = Object.keys(sensoryLabels) as Array<keyof typeof sensoryLabels>
</script>

<template>
  <ul
    class="notes"
    aria-label="Perfil do perfume"
  >
    <li
      v-for="key in dimensions"
      :key="key"
    >
      <UiMeter
        :value="profile[key]"
        :label="sensoryLabels[key]"
        :value-text="levelText(profile[key])"
      />
    </li>
  </ul>
</template>

<style scoped>
.notes {
  display: grid;
  gap: var(--fg-space-3);
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
