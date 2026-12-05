<script setup lang="ts">
import type { Product } from '#catalog/types/product'
import type { KitItem } from '#kit/types/kit'

useSeoMeta({ title: 'Seu kit — Fulgoor' })

const kit = useKitStore()

/** Quanto tempo o "Desfazer" fica na tela. */
const UNDO_MS = 6000

// O kit só guarda a seleção. Nome, imagem e disponibilidade são buscados de novo aqui.
const slugs = computed(() => kit.items.map(item => item.slug))
const { data: products, status } = useAsyncData<Record<string, Product | null>>(
  'kit:products',
  async () => {
    const found = await Promise.all(slugs.value.map(slug =>
      $fetch<Product>(`/api/catalog/products/${encodeURIComponent(slug)}`).then(p => [slug, p] as const).catch(() => [slug, null] as const),
    ))
    return Object.fromEntries(found)
  },
  { watch: [slugs], default: () => ({}), server: false },
)

// O servidor e a primeira pintura renderizam o kit vazio: só decidimos "vazio" depois de hidratar.
const loading = computed(() => !kit.hydrated)
const isEmpty = computed(() => kit.hydrated && kit.count === 0)
// Disponibilidade da apresentação que a pessoa escolheu, não a melhor do perfume.
const availabilityOf = (item: KitItem) =>
  products.value[item.slug]?.presentations.find(p => p.id === item.presentationId)?.availability
const summaryOf = (item: KitItem) => {
  const product = products.value[item.slug]
  return product ? toProductSummary(product) : null
}

// Remover com desfazer
const undo = ref<{ item: KitItem, index: number } | null>(null)
let undoTimer: ReturnType<typeof setTimeout> | undefined

function remove(item: KitItem) {
  const index = kit.items.findIndex(i => i.slug === item.slug)
  kit.remove(item.slug)
  undo.value = { item, index }
  clearTimeout(undoTimer)
  undoTimer = setTimeout(() => (undo.value = null), UNDO_MS)
}

function undoRemove() {
  if (!undo.value) return
  kit.restore(undo.value.item, undo.value.index)
  clearTimeout(undoTimer)
  undo.value = null
}

onScopeDispose(() => clearTimeout(undoTimer))

// O kit não conhece a conversa: a página monta a rota com o texto pronto.
const askForText = (text: string) => navigateTo({ path: '/', query: { q: text } })
const addAnother = () => askForText('Quero mais uma opção para o meu kit')
const swap = (item: KitItem) => askForText(`Quero trocar ${item.name} por outra opção`)
const open = (slug: string) => navigateTo(`/perfume/${slug}`)
</script>

<template>
  <div class="kit">
    <h1 class="kit__title">
      Perfumes que esbanjam a sua personalidade
    </h1>

    <div
      v-if="loading"
      class="kit__grid"
      aria-busy="true"
    >
      <div class="kit__list">
        <div class="kit__skeleton">
          <UiSkeleton />
        </div>
      </div>
    </div>

    <section
      v-else-if="isEmpty"
      class="kit__empty"
    >
      <p class="kit__empty-title">
        Seu kit ainda está vazio
      </p>
      <p class="kit__empty-text">
        Conte como quer se sentir e a gente separa perfumes para você testar em casa.
      </p>
      <UiButton to="/">
        Descobrir perfumes
      </UiButton>
    </section>

    <div
      v-else
      class="kit__grid"
    >
      <ul class="kit__list">
        <li
          v-for="item in kit.items"
          :key="item.slug"
        >
          <CatalogProductCard
            v-if="summaryOf(item)"
            :product="summaryOf(item)!"
            variant="recommendation"
            :reason="item.reason"
            :availability="availabilityOf(item)"
            @select="open(item.slug)"
          >
            <template #actions>
              <div class="kit__actions">
                <UiButton
                  variant="ghost"
                  size="sm"
                  @click="remove(item)"
                >
                  Remover
                </UiButton>
                <UiButton
                  v-if="kit.isFull"
                  variant="soft"
                  size="sm"
                  @click="swap(item)"
                >
                  Trocar
                </UiButton>
              </div>
            </template>
          </CatalogProductCard>

          <!-- Ainda carregando ou fora do catálogo: o item continua visível e removível. -->
          <UiCard
            v-else
            surface="raised"
            class="kit__fallback"
          >
            <p class="kit__fallback-name">
              {{ item.brand }} · {{ item.name }}
            </p>
            <p class="kit__fallback-text">
              {{ status === 'pending' ? 'Atualizando…' : 'Não conseguimos atualizar este perfume.' }}
            </p>
            <UiButton
              variant="ghost"
              size="sm"
              @click="remove(item)"
            >
              Remover
            </UiButton>
          </UiCard>
        </li>

        <li
          v-for="n in kit.remaining"
          :key="`slot-${n}`"
        >
          <KitAddSlot @add="addAnother" />
        </li>
      </ul>

      <KitSummary
        :count="kit.count"
        :capacity="kit.capacity"
      />
    </div>

    <!-- Desfazer: anunciado para leitor de tela -->
    <div
      class="kit__undo-region"
      role="status"
      aria-live="polite"
    >
      <div
        v-if="undo"
        class="kit__undo"
      >
        <span>Removemos {{ undo.item.name }} do seu kit.</span>
        <UiButton
          variant="soft"
          size="sm"
          @click="undoRemove"
        >
          Desfazer
        </UiButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.kit {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-6);
  width: 100%;
  padding-block: var(--fg-space-4) var(--fg-kit-summary-space);
}

.kit__title {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
  line-height: var(--fg-line-height-tight);
}

.kit__grid {
  display: grid;
  gap: var(--fg-space-6);
}

.kit__list {
  display: grid;
  gap: var(--fg-space-4);
  padding: 0;
  margin: 0;
  list-style: none;
}

.kit__skeleton {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--fg-radius-xl);
}

.kit__actions {
  display: flex;
  gap: var(--fg-space-2);
}

.kit__fallback {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  align-items: flex-start;
}

.kit__fallback-name {
  margin: 0;
  font-weight: var(--fg-font-weight-semibold);
}

.kit__fallback-text {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.kit__empty {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  align-items: flex-start;
  padding-block: var(--fg-space-8);
}

.kit__empty-title {
  margin: 0;
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-semibold);
}

.kit__empty-text {
  margin: 0;
  color: var(--fg-text-secondary);
}

.kit__undo {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-3);
  align-items: center;
  justify-content: space-between;
  padding: var(--fg-space-3) var(--fg-space-4);
  font-size: var(--fg-font-size-sm);
  background-color: var(--fg-surface-raised);
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-md);
}

/* Desktop: 2 colunas de cards e resumo lateral */
@media (width >= 1024px) {
  .kit {
    padding-block-end: var(--fg-space-12);
  }

  .kit__grid {
    grid-template-columns: minmax(0, 1fr) 20rem;
    align-items: start;
  }

  .kit__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
