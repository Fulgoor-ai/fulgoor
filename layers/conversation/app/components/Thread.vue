<script setup lang="ts">
import type { Message } from '#conversation/types/message'

/** Distância do fim, em px, que ainda conta como "estava no fim". */
const FOLLOW_TOLERANCE = 80
/** Acima disso, os turnos mais antigos ficam recolhidos para a rolagem não travar. */
const COLLAPSE_AFTER = 50

const props = defineProps<{
  messages: readonly Message[]
  /** Com chave, a rolagem é lembrada e devolvida ao voltar para a conversa. */
  scrollKey?: string
}>()

const emit = defineEmits<{
  retry: [messageId: string]
  continue: [messageId: string]
  stop: []
}>()

const scroller = ref<HTMLElement | null>(null)
const expanded = ref(false)
const hiddenCount = computed(() => (expanded.value ? 0 : Math.max(0, props.messages.length - COLLAPSE_AFTER)))
const visibleMessages = computed(() => props.messages.slice(hiddenCount.value))

/** Mostra tudo mantendo na tela o que a pessoa já estava vendo. */
async function expand() {
  const el = scroller.value
  const before = el ? el.scrollHeight - el.scrollTop : 0
  expanded.value = true
  await nextTick()
  if (el) el.scrollTop = el.scrollHeight - before
}

const atEnd = ref(true)
const hasNew = ref(false)
/** Mensagem cuja resposta já foi alinhada ao topo: não puxamos mais a rolagem nela. */
const alignedId = ref<string | null>(null)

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

/** Alinha o topo da mensagem ao topo visível (o texto vem antes dos cards). */
function alignToStart(id: string) {
  const el = scroller.value
  const target = el?.querySelector<HTMLElement>(`[data-message-id="${id}"]`)
  if (!el || !target) return false
  el.scrollTop += target.getBoundingClientRect().top - el.getBoundingClientRect().top
  onScroll()
  return true
}

function onScroll() {
  const el = scroller.value
  if (!el) return
  if (props.scrollKey) saveScroll(props.scrollKey, el.scrollTop)
  atEnd.value = distanceFromEnd(el) <= FOLLOW_TOLERANCE
  if (atEnd.value) hasNew.value = false
}

watch(signature, async (_, previous) => {
  const before = previous?.split(':')[0]
  const grew = String(props.messages.length) !== before
  // Ao enviar, sempre rola para o fim; senão só segue quem já estava no fim.
  const sent = grew && last.value?.role === 'user'
  await nextTick()
  const m = last.value
  if (m && m.id === alignedId.value) return
  const hasRich = m?.role === 'assistant' && m.parts.some(p => p.type !== 'text')
  if (hasRich && !sent && atEnd.value && alignToStart(m.id)) {
    alignedId.value = m.id
    return
  }
  if (sent || atEnd.value) scrollToEnd()
  else hasNew.value = true
}, { flush: 'post' })

onMounted(() => {
  const saved = props.scrollKey ? loadScroll(props.scrollKey) : null
  if (saved === null || !scroller.value) return scrollToEnd()
  scroller.value.scrollTop = saved
  atEnd.value = distanceFromEnd(scroller.value) <= FOLLOW_TOLERANCE
})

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
        <button
          v-if="hiddenCount"
          type="button"
          class="thread__older"
          @click="expand"
        >
          Mostrar {{ hiddenCount }} {{ hiddenCount === 1 ? 'mensagem anterior' : 'mensagens anteriores' }}
        </button>
        <ConversationMessage
          v-for="message in visibleMessages"
          :key="message.id"
          :message="message"
          @retry="emit('retry', $event)"
          @continue="emit('continue', $event)"
          @stop="emit('stop')"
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
  max-width: var(--fg-width-rich);
  margin-inline: auto;
}

.thread__older {
  align-self: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-4);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  cursor: pointer;
  background-color: var(--fg-action-soft-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
}

.thread__older:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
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
