<script setup lang="ts">
import type { Message } from '#conversation/types/message'

/** Distância do fim, em px, que ainda conta como "estava no fim". */
const FOLLOW_TOLERANCE = 80

const props = defineProps<{ messages: readonly Message[] }>()

const emit = defineEmits<{
  retry: [messageId: string]
}>()

const scroller = ref<HTMLElement | null>(null)
const atEnd = ref(true)
const hasNew = ref(false)

const last = computed(() => props.messages.at(-1))
const isOpen = computed(() => last.value?.status === 'pending' || last.value?.status === 'streaming')

// Muda quando chega mensagem, parte ou texto novo.
const signature = computed(() => {
  const m = last.value
  const size = m?.parts.reduce((total, p) => total + (p.type === 'text' ? p.text.length : 1), 0) ?? 0
  return `${props.messages.length}:${m?.status}:${size}`
})

function distanceFromEnd(el: HTMLElement) {
  return el.scrollHeight - el.scrollTop - el.clientHeight
}

function scrollToEnd() {
  const el = scroller.value
  if (!el) return
  el.scrollTop = el.scrollHeight
  atEnd.value = true
  hasNew.value = false
}

function onScroll() {
  const el = scroller.value
  if (!el) return
  atEnd.value = distanceFromEnd(el) <= FOLLOW_TOLERANCE
  if (atEnd.value) hasNew.value = false
}

watch(signature, async (_, previous) => {
  const before = previous?.split(':')[0]
  const grew = String(props.messages.length) !== before
  // Ao enviar, sempre rola para o fim; senão só segue quem já estava no fim.
  const sent = grew && last.value?.role === 'user'
  await nextTick()
  if (sent || atEnd.value) scrollToEnd()
  else hasNew.value = true
}, { flush: 'post' })

onMounted(scrollToEnd)

defineExpose({ scrollToEnd })
</script>

<template>
  <div class="thread">
    <div
      ref="scroller"
      class="thread__scroller"
      role="log"
      aria-live="polite"
      aria-label="Conversa com o Fulgoor"
      :aria-busy="isOpen || undefined"
      tabindex="0"
      @scroll.passive="onScroll"
    >
      <div class="thread__list">
        <ConversationMessage
          v-for="message in messages"
          :key="message.id"
          :message="message"
          @retry="emit('retry', $event)"
        />
      </div>
    </div>

    <div
      v-if="hasNew"
      class="thread__new"
    >
      <ConversationNewMessagesButton @click="scrollToEnd" />
    </div>
  </div>
</template>

<style scoped>
.thread {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
}

.thread__scroller {
  flex: 1;
  min-height: 0;
  padding-block: var(--fg-space-4);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.thread__list {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
  max-width: var(--fg-width-thread);
  margin-inline: auto;
}

.thread__new {
  position: absolute;
  inset-inline: 0;
  inset-block-end: var(--fg-space-2);
  display: flex;
  justify-content: center;
  pointer-events: none;
}

.thread__new > * {
  pointer-events: auto;
}
</style>
