<script setup lang="ts">
import type { MessagePart, MoodOption } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'mood-picker' }> }>()

const emit = defineEmits<{
  /** A pessoa escolheu uma sensação. */
  select: [option: MoodOption]
}>()

const actions = usePartActions()

const track = ref<HTMLElement | null>(null)
const { moreStart, moreEnd, scrollPage } = useScrollEdges(track)

function pick(option: MoodOption) {
  emit('select', option)
  actions.send?.(option.prompt)
}
</script>

<template>
  <div class="scroll-wrap">
    <ul
      ref="track"
      class="mood scroll-edges"
      aria-label="Como você gostaria de se sentir"
      :data-more-start="moreStart || undefined"
      :data-more-end="moreEnd || undefined"
    >
      <li
        v-for="option in part.options"
        :key="option.id"
        class="mood__item"
      >
        <UiCard
          as="div"
          surface="glass"
          padding="sm"
          interactive
          class="mood__card"
        >
          <!-- Imagens do seletor chegam com a MIR-59; até lá, o placeholder neutro. -->
          <UiImage
            :src="null"
            alt=""
            ratio="4/3"
            radius="md"
          />
          <button
            type="button"
            class="mood__button stretched-link"
            @click="pick(option)"
          >
            {{ option.label }}
          </button>
          <span
            v-if="option.description"
            class="mood__description"
          >
            {{ option.description }}
          </span>
        </UiCard>
      </li>
    </ul>
    <UiScrollHint
      :more-start="moreStart"
      :more-end="moreEnd"
      @page="scrollPage"
    />
  </div>
</template>

<style scoped>
/* Mobile: rolagem horizontal com snap; o terceiro card aparece cortado */
.mood {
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

.mood::-webkit-scrollbar {
  display: none;
}

.mood__item {
  flex: 0 0 var(--fg-mood-card-width);
  min-width: 0;
  scroll-snap-align: start;
}

.mood__card {
  gap: var(--fg-space-2);
  height: 100%;
}

.mood__button {
  padding: 0;
  font: inherit;
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  text-align: start;
  cursor: pointer;
  background: none;
  border: 0;
}

.mood__description {
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

/* Desktop: os 3 visíveis, sem rolagem */
@media (width >= 1024px) {
  .mood {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    overflow-x: visible;
  }

  .mood__item {
    flex: none;
  }
}
</style>
