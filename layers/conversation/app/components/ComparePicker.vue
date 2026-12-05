<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'
import { COMPARE_MAX, COMPARE_MIN } from '../utils/compare'

const props = defineProps<{ products: readonly ProductSummary[] }>()

const emit = defineEmits<{
  compare: [products: ProductSummary[]]
  cancel: []
}>()

const selected = ref<string[]>([])

const canCompare = computed(() => selected.value.length >= COMPARE_MIN && selected.value.length <= COMPARE_MAX)
const atLimit = computed(() => selected.value.length >= COMPARE_MAX)

function toggle(slug: string) {
  selected.value = selected.value.includes(slug)
    ? selected.value.filter(s => s !== slug)
    : atLimit.value ? selected.value : [...selected.value, slug]
}

function submit() {
  if (!canCompare.value) return
  emit('compare', props.products.filter(p => selected.value.includes(p.slug)))
}
</script>

<template>
  <section
    class="picker"
    aria-label="Escolher perfumes para comparar"
  >
    <p
      id="compare-help"
      class="picker__help"
    >
      Escolha de {{ COMPARE_MIN }} a {{ COMPARE_MAX }} perfumes para comparar.
    </p>
    <div
      class="picker__chips"
      role="group"
      aria-label="Perfumes"
    >
      <UiChip
        v-for="product in products"
        :key="product.slug"
        :selected="selected.includes(product.slug)"
        :disabled="atLimit && !selected.includes(product.slug)"
        @click="toggle(product.slug)"
      >
        {{ product.name }}
      </UiChip>
    </div>
    <div class="picker__actions">
      <UiButton
        variant="ghost"
        size="sm"
        @click="emit('cancel')"
      >
        Cancelar
      </UiButton>
      <UiButton
        size="sm"
        :disabled="!canCompare"
        aria-describedby="compare-help"
        @click="submit"
      >
        Comparar
      </UiButton>
    </div>
  </section>
</template>

<style scoped>
.picker {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
}

.picker__help {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.picker__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}

.picker__actions {
  display: flex;
  gap: var(--fg-space-2);
  justify-content: flex-end;
}
</style>
