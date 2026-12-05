<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'

const props = defineProps<{ product: ProductSummary }>()

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  /** A pessoa escolheu uma apresentação que pode ser comprada. */
  pick: [presentationId: string]
}>()

const dialog = ref<HTMLDialogElement | null>(null)

// Só decants: é um kit para testar em casa. O estado de cada um vem da API.
const decants = computed(() => props.product.presentations.filter(p => p.kind === 'decant'))
const purchasable = (state: string) => state === 'ready' || state === 'on_order'

// <dialog> nativo: foco preso, Esc fecha e o fundo fica inerte sem código nosso.
function sync(value: boolean) {
  const el = dialog.value
  if (!el) return
  if (value && !el.open) {
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
  }
  else if (!value && el.open) {
    if (typeof el.close === 'function') el.close()
    else el.removeAttribute('open')
  }
}

watch(open, sync, { flush: 'post' })
onMounted(() => sync(open.value))

// Toque no fundo (no próprio <dialog>, fora do conteúdo) fecha.
function onBackdrop(event: MouseEvent) {
  if (event.target === dialog.value) open.value = false
}

function pick(id: string) {
  emit('pick', id)
  open.value = false
}
</script>

<template>
  <dialog
    ref="dialog"
    class="picker"
    :aria-label="`Escolher decant de ${product.name}`"
    @close="open = false"
    @click="onBackdrop"
  >
    <div class="picker__content">
      <h2 class="picker__title">
        {{ product.name }}
      </h2>
      <p class="picker__brand">
        {{ product.brand }}
      </p>

      <ul
        class="picker__list"
        aria-label="Apresentações"
      >
        <li
          v-for="presentation in decants"
          :key="presentation.id"
          class="picker__item"
        >
          <div class="picker__info">
            <p class="picker__name">
              Decant de {{ presentation.volumeMl }} ml
            </p>
            <p class="picker__availability">
              {{ availabilityText(presentation.availability) }}
            </p>
          </div>
          <UiPrice
            :cents="presentation.priceCents"
            size="md"
          />
          <UiButton
            v-if="purchasable(presentation.availability.state)"
            size="sm"
            :aria-label="`Adicionar decant de ${presentation.volumeMl} ml ao kit`"
            @click="pick(presentation.id)"
          >
            Adicionar
          </UiButton>
        </li>
      </ul>

      <p
        v-if="!decants.length"
        class="picker__empty"
      >
        Este perfume não tem decant no momento.
      </p>

      <UiButton
        variant="ghost"
        block
        @click="open = false"
      >
        Cancelar
      </UiButton>
    </div>
  </dialog>
</template>

<style scoped>
.picker {
  width: min(100% - var(--fg-space-8), var(--fg-kit-picker-width));
  padding: 0;
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-raised);
  border: 0;
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-md);
}

.picker::backdrop {
  background-color: var(--fg-overlay-scrim);
}

.picker__content {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-5);
}

.picker__title {
  margin: 0;
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-semibold);
  overflow-wrap: anywhere;
}

.picker__brand {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.picker__list {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: 0;
  margin: 0;
  list-style: none;
}

.picker__item {
  display: grid;
  grid-template-columns: 1fr auto auto;
  gap: var(--fg-space-3);
  align-items: center;
}

.picker__name,
.picker__availability {
  margin: 0;
}

.picker__name {
  font-weight: var(--fg-font-weight-semibold);
}

.picker__availability,
.picker__empty {
  margin: 0;
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}
</style>
