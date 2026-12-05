<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'
import type { MessagePart } from '#conversation/types/message'

const props = defineProps<{ part: Extract<MessagePart, { type: 'product-carousel' }> }>()

/** Quantos cards cabem sem rolar no desktop. As setas só existem acima disso. */
const VISIBLE_DESKTOP = 3

const scroller = ref<HTMLElement | null>(null)
const { moreStart, moreEnd } = useScrollEdges(scroller)
const hasArrows = computed(() => props.part.products.length > VISIBLE_DESKTOP)

const cards = () => [...(scroller.value?.querySelectorAll<HTMLElement>('article') ?? [])]

function step(direction: 1 | -1) {
  const el = scroller.value
  const first = cards()[0]
  if (!el || !first) return
  const gap = Number.parseFloat(getComputedStyle(el).columnGap) || 0
  el.scrollBy({ left: direction * (first.offsetWidth + gap), behavior: 'smooth' })
}

// Setas do teclado movem o foco entre os cards; o navegador rola até o card focado.
function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  const links = cards().map(card => card.querySelector<HTMLElement>('button'))
  const current = links.findIndex(link => link === document.activeElement)
  if (current === -1) return
  const next = links[current + (event.key === 'ArrowRight' ? 1 : -1)]
  if (!next) return
  event.preventDefault()
  next.focus()
}

// Escolher o decant: abre a escolha de apresentação; o kit decide e avisa.
const { has, canChoose, add } = useAddToKit()
const chosen = ref<ProductSummary | null>(null)
const picking = ref(false)

function choose(product: ProductSummary) {
  if (!canChoose(product)) return
  chosen.value = product
  picking.value = true
}

function onPick(presentationId: string) {
  if (chosen.value) add(chosen.value, presentationId)
}

// A página do perfume é da issue de detalhe; aqui só traduzimos `select` em navegação.
function open(product: ProductSummary) {
  navigateTo(`/perfume/${product.slug}`)
}
</script>

<template>
  <div class="carousel">
    <button
      v-if="hasArrows"
      type="button"
      class="carousel__arrow carousel__arrow--prev"
      aria-label="Perfumes anteriores"
      @click="step(-1)"
    >
      <UiIcon
        name="lucide:chevron-left"
        aria-hidden="true"
      />
    </button>

    <ul
      ref="scroller"
      class="carousel__track scroll-edges"
      :data-more-start="moreStart || undefined"
      :data-more-end="moreEnd || undefined"
      role="group"
      aria-roledescription="carrossel"
      aria-label="Perfumes sugeridos"
      @keydown="onKeydown"
    >
      <li
        v-for="product in part.products"
        :key="product.id"
        class="carousel__item"
      >
        <CatalogProductCard
          :product="product"
          variant="compact"
          @select="open"
        >
          <template #actions>
            <span
              v-if="has(product.slug)"
              class="carousel__in-kit"
            >
              <UiIcon
                name="lucide:check"
                aria-hidden="true"
              />
              No kit
            </span>
            <button
              v-else
              type="button"
              class="carousel__choose"
              :aria-label="`Escolher decant de ${product.name}`"
              @click="choose(product)"
            >
              Escolher decant
            </button>
          </template>
        </CatalogProductCard>
      </li>
    </ul>

    <button
      v-if="hasArrows"
      type="button"
      class="carousel__arrow carousel__arrow--next"
      aria-label="Próximos perfumes"
      @click="step(1)"
    >
      <UiIcon
        name="lucide:chevron-right"
        aria-hidden="true"
      />
    </button>

    <KitPresentationPicker
      v-if="chosen"
      v-model:open="picking"
      :product="chosen"
      @pick="onPick"
    />
  </div>
</template>

<style scoped>
.carousel {
  position: relative;
  min-width: 0;
}

/* Mobile: rolagem horizontal com snap; o próximo card aparece pela metade */
.carousel__track {
  display: flex;
  gap: var(--fg-space-3);
  padding: var(--fg-space-1);
  margin: 0;
  overflow-x: auto;
  list-style: none;
  scroll-padding-inline: var(--fg-space-1);
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.carousel__track::-webkit-scrollbar {
  display: none;
}

.carousel__item {
  flex: 0 0 var(--fg-carousel-card-width);
  min-width: 0;
  scroll-snap-align: start;
}

.carousel__choose,
.carousel__in-kit {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
  justify-content: center;
  width: 100%;
  min-height: var(--fg-tap-target);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
}

.carousel__choose {
  color: var(--fg-text-accent);
  cursor: pointer;
  background-color: var(--fg-action-soft-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
}

.carousel__in-kit {
  color: var(--fg-text-success);
}

.carousel__arrow {
  display: none;
}

/* Desktop: até 3 cards visíveis; com mais, setas */
@media (width >= 1024px) {
  .carousel__item {
    flex-basis: calc((100% - var(--fg-space-3) * 2) / 3);
  }

  .carousel__arrow {
    position: absolute;
    inset-block-start: 50%;
    z-index: var(--fg-z-above-link);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--fg-tap-target);
    height: var(--fg-tap-target);
    color: var(--fg-text-primary);
    cursor: pointer;
    background-color: var(--fg-surface-raised);
    border: 0;
    border-radius: var(--fg-radius-pill);
    box-shadow: var(--fg-shadow-md);
    transform: translateY(-50%);
  }

  .carousel__arrow--prev {
    inset-inline-start: calc(var(--fg-space-4) * -1);
  }

  .carousel__arrow--next {
    inset-inline-end: calc(var(--fg-space-4) * -1);
  }
}
</style>
