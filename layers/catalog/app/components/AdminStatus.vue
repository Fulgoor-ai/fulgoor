<script setup lang="ts">
import type { ProductStatus } from '#catalog/types/admin'
import { productStatusIcons, productStatusLabels } from '../utils/labels'

defineProps<{ status: ProductStatus }>()
</script>

<template>
  <span
    class="status"
    :class="`status--${status}`"
  >
    <UiIcon
      :name="productStatusIcons[status]"
      aria-hidden="true"
    />
    {{ productStatusLabels[status] }}
  </span>
</template>

<style scoped>
.status {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
  padding: var(--fg-space-1) var(--fg-space-2);
  font-size: var(--fg-font-size-xs);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-pill);
}

.status--published {
  color: var(--fg-text-success);
  background-color: var(--fg-surface-accent);
}

.status--inactive {
  color: var(--fg-text-secondary);
}
</style>
