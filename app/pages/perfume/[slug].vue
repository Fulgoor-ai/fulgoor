<script setup lang="ts">
definePageMeta({ header: 'back' })

const route = useRoute()
const slug = computed(() => String(route.params.slug))
const goBack = useGoBack()

const { data: product, error, status, refresh } = useProduct(slug)

const notFound = computed(() => error.value?.statusCode === 404)

useSeoMeta({
  title: () => product.value ? `${product.value.name}, ${product.value.brand} — Fulgoor` : 'Perfume — Fulgoor',
  description: () => product.value?.description.slice(0, 160),
})

const summary = computed(() => product.value ? toProductSummary(product.value) : null)

// Apresentação escolhida: por padrão, o primeiro decant que pode ser comprado.
const kit = useKitStore()
const { has, isFull, canChoose, add } = useAddToKit()
const purchasable = (state: string) => state === 'ready' || state === 'on_order'
const chosenId = ref<string>()
const presentations = computed(() => product.value?.presentations ?? [])
const selected = computed(() =>
  presentations.value.find(p => p.id === chosenId.value)
  ?? presentations.value.find(p => p.kind === 'decant' && purchasable(p.availability.state))
  ?? presentations.value[0],
)
const selectedLabel = computed(() =>
  selected.value ? `${selected.value.kind === 'decant' ? 'Decant' : 'Frasco'} de ${selected.value.volumeMl} ml` : '',
)
const inKit = computed(() => !!summary.value && has(summary.value.slug))
const blockedByFull = computed(() => isFull.value && !inKit.value)
const wantsNotice = ref(false)
watch(selected, () => (wantsNotice.value = false))

// Ação principal por estado da apresentação escolhida (a UI não decide nada sozinha).
const primary = computed<'add' | 'in_kit' | 'full' | 'bottle' | 'notify' | 'unavailable'>(() => {
  const p = selected.value
  if (!p) return 'unavailable'
  if (p.availability.state === 'unavailable') return 'unavailable'
  if (p.availability.state === 'interest_list') return 'notify'
  if (p.kind === 'bottle') return 'bottle'
  if (inKit.value) return 'in_kit'
  return blockedByFull.value ? 'full' : 'add'
})

function addSelected() {
  const s = summary.value
  const p = selected.value
  if (!s || !p || !canChoose(s)) return
  add(s, p.id)
}

const fromCents = computed(() => product.value ? Math.min(...product.value.presentations.map(p => p.priceCents)) : 0)
const image = computed(() => product.value?.images[0] ?? null)
</script>

<template>
  <div
    class="detail"
    :aria-busy="status === 'pending' || undefined"
  >
    <!-- Carregando: mesmas dimensões finais, sem pulo -->
    <div
      v-if="status === 'pending' && !product"
      class="detail__grid"
    >
      <div class="detail__media detail__media--skeleton">
        <UiSkeleton />
      </div>
      <div class="detail__info">
        <UiSkeleton shape="text" />
        <UiSkeleton shape="text" />
        <UiSkeleton shape="text" />
      </div>
    </div>

    <!-- 404 -->
    <section
      v-else-if="notFound"
      class="detail__state"
    >
      <h1 class="detail__state-title">
        Esse perfume não está disponível por aqui
      </h1>
      <p class="detail__state-text">
        Volte para a conversa e peça outra opção.
      </p>
      <UiButton @click="goBack">
        Voltar à conversa
      </UiButton>
    </section>

    <!-- Erro -->
    <section
      v-else-if="error"
      class="detail__state"
      role="alert"
    >
      <h1 class="detail__state-title">
        Não conseguimos carregar o perfume
      </h1>
      <p class="detail__state-text">
        Confira sua conexão e tente de novo.
      </p>
      <UiButton @click="refresh()">
        Tentar de novo
      </UiButton>
    </section>

    <article
      v-else-if="product"
      class="detail__grid"
    >
      <div class="detail__media">
        <UiImage
          :src="image?.url ?? null"
          :alt="image?.alt ?? product.name"
          ratio="16/9"
          radius="lg"
          sizes="(min-width: 1024px) 560px, 100vw"
          priority
        />
      </div>

      <div class="detail__info">
        <header class="detail__header">
          <p class="detail__brand">
            {{ product.brand }}
          </p>
          <h1 class="detail__name">
            {{ product.name }}
          </h1>
          <p
            v-if="product.version"
            class="detail__version"
          >
            {{ product.version }}
          </p>
          <p class="detail__price">
            <span class="detail__from">a partir de</span>
            <UiPrice
              :cents="fromCents"
              size="lg"
            />
          </p>
        </header>

        <fieldset class="detail__presentations">
          <legend class="detail__legend">
            Apresentação
          </legend>
          <label
            v-for="p in presentations"
            :key="p.id"
            class="detail__option"
            :class="{ 'detail__option--selected': p.id === selected?.id }"
          >
            <input
              v-model="chosenId"
              type="radio"
              name="presentation"
              class="visually-hidden"
              :value="p.id"
              :checked="p.id === selected?.id"
            >
            <span class="detail__option-main">
              <span class="detail__option-name">
                {{ p.kind === 'decant' ? 'Decant' : 'Frasco' }} de {{ p.volumeMl }} ml
              </span>
              <CatalogAvailability :availability="p.availability" />
            </span>
            <UiPrice
              :cents="p.priceCents"
              size="md"
            />
          </label>
        </fieldset>

        <div
          v-if="selected"
          class="detail__actions"
        >
          <CatalogAvailability
            :availability="selected.availability"
            variant="detail"
          />

          <UiButton
            v-if="primary === 'in_kit'"
            variant="soft"
            block
            disabled
          >
            <template #leading>
              <UiIcon
                name="lucide:check"
                aria-hidden="true"
              />
            </template>
            No seu kit
          </UiButton>
          <template v-else-if="primary === 'full'">
            <p class="detail__note">
              Seu kit já tem {{ kit.capacity }} perfumes
            </p>
            <UiButton
              to="/kit"
              variant="soft"
              block
            >
              Ver kit
            </UiButton>
          </template>
          <p
            v-else-if="primary === 'bottle'"
            class="detail__note"
          >
            O frasco entra pelo crédito do kit: teste os decants em casa e converta o valor.
          </p>
          <template v-else-if="primary === 'notify'">
            <UiButton
              v-if="!wantsNotice"
              block
              @click="wantsNotice = true"
            >
              Quero ser avisado
            </UiButton>
            <CatalogInterestForm
              v-else
              :presentation-id="selected.id"
              :presentation-label="selectedLabel"
            />
          </template>
          <template v-else-if="primary === 'unavailable'">
            <UiButton
              block
              disabled
              aria-describedby="unavailable-reason"
            >
              Indisponível
            </UiButton>
            <p
              id="unavailable-reason"
              class="detail__note"
            >
              Esta apresentação está indisponível no momento.
            </p>
          </template>
          <UiButton
            v-else
            block
            @click="addSelected"
          >
            Adicionar ao kit
          </UiButton>
        </div>

        <p
          v-if="product.description"
          class="detail__description"
        >
          {{ product.description }}
        </p>

        <section class="detail__section">
          <UiSectionLabel>Notas</UiSectionLabel>
          <CatalogNotes :profile="product.profile" />
        </section>

        <section
          v-if="product.accords.length"
          class="detail__section"
        >
          <UiSectionLabel>Acordes</UiSectionLabel>
          <CatalogAccords :accords="product.accords" />
        </section>

        <section
          v-if="product.occasions.length"
          class="detail__section"
        >
          <UiSectionLabel>Ocasião</UiSectionLabel>
          <CatalogOccasion :occasions="product.occasions" />
        </section>
      </div>
    </article>
  </div>
</template>

<style scoped>
.detail {
  width: 100%;
  padding-block: var(--fg-space-4) var(--fg-space-12);
}

.detail__grid {
  display: grid;
  gap: var(--fg-space-6);
}

.detail__media--skeleton {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--fg-radius-lg);
}

.detail__info {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-6);
  min-width: 0;
}

.detail__header {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
}

.detail__brand,
.detail__version {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.detail__name {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-semibold);
  line-height: var(--fg-line-height-tight);
  overflow-wrap: anywhere;
}

.detail__price {
  display: flex;
  gap: var(--fg-space-2);
  align-items: baseline;
  margin: var(--fg-space-2) 0 0;
}

.detail__from {
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

.detail__actions {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
}

.detail__presentations {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  min-width: 0;
  padding: 0;
  margin: 0;
  border: 0;
}

.detail__legend {
  padding: 0;
  margin-block-end: var(--fg-space-2);
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-medium);
  color: var(--fg-text-secondary);
}

.detail__option {
  display: flex;
  gap: var(--fg-space-3);
  align-items: center;
  justify-content: space-between;
  min-height: var(--fg-tap-target);
  padding: var(--fg-space-3);
  cursor: pointer;
  background-color: var(--fg-surface-raised);
  border: var(--fg-border-width-thin) solid var(--fg-border-strong);
  border-radius: var(--fg-radius-lg);
}

/* Selecionado: borda de destaque + ícone de estado no texto, não só cor. */
.detail__option--selected {
  border-color: var(--fg-border-accent);
  box-shadow: var(--fg-focus-ring);
}

.detail__option:has(:focus-visible) {
  box-shadow: var(--fg-focus-ring);
}

.detail__option-main {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  min-width: 0;
}

.detail__option-name {
  font-weight: var(--fg-font-weight-semibold);
}

.detail__note {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.detail__description {
  margin: 0;
  line-height: var(--fg-line-height-normal);
  color: var(--fg-text-secondary);
}

.detail__section {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
}

.detail__state {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  align-items: flex-start;
  padding-block: var(--fg-space-12);
}

.detail__state-title {
  margin: 0;
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-semibold);
}

.detail__state-text {
  margin: 0;
  color: var(--fg-text-secondary);
}

/* Desktop: imagem fixa à esquerda, informações à direita */
@media (width >= 1024px) {
  .detail__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--fg-space-10);
    align-items: start;
  }

  .detail__media {
    position: sticky;
    inset-block-start: calc(var(--fg-header-height) + var(--fg-space-4));
  }
}
</style>
