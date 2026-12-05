<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'product-comparison' }> }>()

const open = (product: ProductSummary) => navigateTo(`/perfume/${product.slug}`)
</script>

<template>
  <ul
    class="compare"
    role="group"
    aria-label="Comparação de perfumes"
  >
    <li
      v-for="product in part.products"
      :key="product.id"
      class="compare__item"
    >
      <CatalogProductCard
        :product="product"
        variant="compare"
        @select="open"
      />
    </li>
  </ul>
</template>

<style scoped>
/* Mobile: 2 cards visíveis lado a lado; com 3, rolagem com snap */
.compare {
  display: flex;
  gap: var(--fg-space-3);
  align-items: stretch;
  padding: var(--fg-space-1);
  margin: 0;
  overflow-x: auto;
  list-style: none;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.compare::-webkit-scrollbar {
  display: none;
}

.compare__item {
  display: flex;
  flex: 0 0 calc((100% - var(--fg-space-3)) / 2);
  min-width: 0;
  scroll-snap-align: start;
}

/* Desktop: até 3 lado a lado */
@media (width >= 1024px) {
  .compare__item {
    flex-basis: calc((100% - var(--fg-space-3) * 2) / 3);
  }
}
</style>
