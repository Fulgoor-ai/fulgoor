<script setup lang="ts">
import type { Conversation } from '../utils/conversationStorage'
import { relativeTime } from '../utils/relativeTime'

defineProps<{ conversations: readonly Conversation[], now?: Date }>()

const emit = defineEmits<{
  remove: [id: string]
}>()

/** Conversa esperando confirmação de apagar. */
const confirming = ref<string | null>(null)

const titleOf = (c: Conversation) =>
  c.messages.find(m => m.role === 'user')?.parts.flatMap(p => (p.type === 'text' ? [p.text] : [])).join(' ') || c.title || 'Conversa'

function confirm(id: string) {
  emit('remove', id)
  confirming.value = null
}
</script>

<template>
  <ul class="list">
    <li
      v-for="c in conversations"
      :key="c.id"
      class="list__item"
    >
      <div
        v-if="confirming === c.id"
        class="list__confirm"
        role="group"
        :aria-label="`Apagar conversa: ${titleOf(c)}`"
      >
        <p class="list__confirm-text">
          Apagar esta conversa? Não dá para desfazer.
        </p>
        <UiButton
          variant="ghost"
          size="sm"
          @click="confirming = null"
        >
          Cancelar
        </UiButton>
        <UiButton
          size="sm"
          @click="confirm(c.id)"
        >
          Apagar
        </UiButton>
      </div>
      <template v-else>
        <NuxtLink
          :to="`/conversa/${c.id}`"
          class="list__link"
        >
          <span class="list__title">{{ titleOf(c) }}</span>
          <span class="list__date">{{ relativeTime(c.updatedAt, now) }}</span>
        </NuxtLink>
        <UiIconButton
          :label="`Apagar conversa: ${titleOf(c)}`"
          icon="lucide:trash-2"
          @click="confirming = c.id"
        />
      </template>
    </li>
  </ul>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.list__item {
  display: flex;
  gap: var(--fg-space-2);
  align-items: center;
  padding-inline-start: var(--fg-space-4);
  background-color: var(--fg-surface-glass);
  border-radius: var(--fg-radius-xl);
}

.list__item:hover {
  background-color: var(--fg-surface-raised);
}

.list__link {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: var(--fg-space-1);
  min-width: 0;
  min-height: var(--fg-tap-target);
  padding-block: var(--fg-space-3);
  color: inherit;
  text-decoration: none;
}

.list__title {
  overflow: hidden;
  font-weight: var(--fg-font-weight-semibold);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.list__date {
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

.list__confirm {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  align-items: center;
  padding-block: var(--fg-space-2);
  padding-inline-end: var(--fg-space-3);
}

.list__confirm-text {
  flex: 1 1 100%;
  margin: 0;
  font-size: var(--fg-font-size-sm);
}
</style>
