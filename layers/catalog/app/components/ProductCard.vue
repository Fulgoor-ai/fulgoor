<script setup lang="ts">
import type { Availability, ProductSummary, SensoryProfile } from '#catalog/types/product'

const props = withDefaults(defineProps<{
  /** `compare` usa o `profile` para as barras; sem ele, o card cai no compacto. */
  product: ProductSummary & { profile?: SensoryProfile }
  /** compact = carrossel da conversa · compare = com barras · recommendation = card branco do kit */
  variant?: 'compact' | 'compare' | 'recommendation'
  /** Só na `recommendation`: "Por que combina com você". */
  reason?: string
  /** Disponibilidade a mostrar. Sem ela, a melhor entre as apresentações (a do `product`). */
  availability?: Availability
}>(), {
  variant: 'compact',
  reason: undefined,
  availability: undefined,
})

const emit = defineEmits<{
  /** A pessoa quer abrir o perfume. Quem decide para onde ir é o pai. */
  select: [product: ProductSummary]
}>()

defineSlots<{
  /** Só na `recommendation`: o botão do kit. Fica acima do link do card. */
  actions?: (props: { product: ProductSummary }) => unknown
}>()

const isRecommendation = computed(() => props.variant === 'recommendation')
const showNotes = computed(() => props.variant === 'compare' && !!props.product.profile)

const image = computed(() => props.product.image)
const shownAvailability = computed(() => props.availability ?? props.product.availability)
// Na comparação as barras precisam alinhar entre os cards: a disponibilidade vai por último.
const availabilityLast = computed(() => props.variant === 'compare')
</script>

<template>
  <UiCard
    as="article"
    :surface="isRecommendation ? 'raised' : 'glass'"
    :padding="isRecommendation ? 'md' : 'sm'"
    interactive
    class="product-card"
    :class="`product-card--${variant}`"
    :data-focus-return="`product:${product.slug}`"
  >
    <UiImage
      :src="image?.url ?? null"
      :alt="image?.alt ?? product.name"
      :ratio="isRecommendation ? '16/9' : '1/1'"
      radius="md"
      :sizes="isRecommendation ? '(min-width: 1024px) 360px, 100vw' : '160px'"
    />

    <div class="product-card__body">
      <p
        v-if="isRecommendation"
        class="product-card__badge"
      >
        Combina com você
      </p>

      <p class="product-card__brand">
        {{ product.brand }}
      </p>

      <div class="product-card__title-row">
        <h3 class="product-card__name">
          <button
            type="button"
            class="product-card__link stretched-link"
            @click="emit('select', product)"
          >
            {{ product.name }}
          </button>
        </h3>
        <UiIcon
          v-if="!isRecommendation"
          name="lucide:arrow-right"
          class="product-card__arrow"
        />
      </div>

      <p class="product-card__price">
        <span class="product-card__from">a partir de</span>
        <UiPrice
          :cents="product.fromPriceCents"
          size="md"
        />
      </p>

      <CatalogAvailability
        v-if="!availabilityLast"
        :availability="shownAvailability"
        class="product-card__availability"
      />

      <template v-if="isRecommendation && reason">
        <UiSectionLabel as="p">
          Por que combina com você
        </UiSectionLabel>
        <p class="product-card__reason">
          {{ reason }}
        </p>
      </template>

      <CatalogNotes
        v-if="showNotes && product.profile"
        :profile="product.profile"
        class="product-card__notes"
      />

      <CatalogAvailability
        v-if="availabilityLast"
        :availability="shownAvailability"
        class="product-card__availability"
      />

      <div
        v-if="$slots.actions"
        class="product-card__actions"
      >
        <slot
          name="actions"
          :product="product"
        />
      </div>
    </div>
  </UiCard>
</template>

<style scoped>
.product-card {
  width: 100%;
  gap: var(--fg-space-3);
}

.product-card__body {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  min-width: 0;
}

.product-card__badge {
  margin: 0;
  font-size: var(--fg-font-size-xs);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-success);
}

.product-card__availability {
  margin-block-start: var(--fg-space-1);
}

.product-card__brand {
  margin: 0;
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

.product-card__title-row {
  display: flex;
  gap: var(--fg-space-2);
  align-items: flex-start;
  justify-content: space-between;
}

.product-card__name {
  min-width: 0;
  margin: 0;
  font-size: var(--fg-font-size-md);
  font-weight: var(--fg-font-weight-semibold);
  line-height: var(--fg-line-height-snug);
  overflow-wrap: anywhere;
}

/* Comparação: o título ocupa sempre 2 linhas, para as barras ficarem alinhadas entre os cards */
.product-card--compare .product-card__title-row {
  min-height: calc(var(--fg-font-size-md) * var(--fg-line-height-snug) * 2);
}

.product-card--compare {
  height: 100%;
}

/* Nome longo quebra em até 2 linhas com reticências */
.product-card__link {
  display: -webkit-box;
  padding: 0;
  overflow: hidden;
  font: inherit;
  color: inherit;
  text-align: start;
  cursor: pointer;
  background: none;
  border: 0;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.product-card__arrow {
  flex: none;
  color: var(--fg-text-secondary);
}

.product-card__price {
  display: flex;
  gap: var(--fg-space-2);
  align-items: baseline;
  margin: 0;
}

.product-card__from {
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

.product-card__reason {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  line-height: var(--fg-line-height-normal);
  color: var(--fg-text-secondary);
}

.product-card__notes {
  margin-block-start: var(--fg-space-2);
}

/* Ações ficam acima do link que cobre o card */
.product-card__actions {
  position: relative;
  z-index: var(--fg-z-above-link);
  margin-block-start: var(--fg-space-3);
}
</style>
