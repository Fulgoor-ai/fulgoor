<script setup lang="ts">
import type { ProductSummary } from '#catalog/types/product'
import type { Suggestion } from '#conversation/types/message'

definePageMeta({ pageTransition: { name: 'fade', mode: 'out-in' } })

const route = useRoute()
const id = computed(() => String(route.params.id))

const { conversation, messages, isBusy, send, stop, retry, resume } = useConversation(id)

useSeoMeta({ title: () => conversation.value?.title ? `${conversation.value.title} — Fulgoor` : 'Conversa — Fulgoor' })

// Conversa que não existe neste aparelho: volta para o começo. Só no cliente
// (o servidor não conhece as conversas, elas ficam no localStorage).
onMounted(() => {
  if (!conversation.value) navigateTo('/', { replace: true })
})

providePartActions({ send: value => onSubmit(value) })

const online = useOnline()

const text = ref('')
const composer = ref<{ focus: () => void } | null>(null)

const composerState = computed(() => {
  const status = messages.value.at(-1)?.status
  if (status === 'pending') return 'sending'
  if (status === 'streaming') return 'streaming'
  return 'idle'
})

// Só o último turno da IA, depois de completo, oferece sugestões. Ao enviar, somem.
// Conversa retomada: sugestões de turnos antigos não voltam. Só as de uma resposta
// que chegou nesta visita (a que estava pendente ou em andamento quando a tela abriu ou depois).
const live = reactive(new Set<string>())
const markLive = () => {
  const last = messages.value.at(-1)
  if (last && (last.status === 'pending' || last.status === 'streaming')) live.add(last.id)
}
markLive()
watch(() => messages.value.at(-1)?.status, markLive)

const suggestions = computed(() => {
  const last = messages.value.at(-1)
  if (last?.role !== 'assistant' || last.status !== 'complete' || !live.has(last.id)) return []
  return last.parts.flatMap(part => (part.type === 'suggestions' ? part.items : []))
})

// "Comparar fragrâncias" usa os perfumes do último carrossel. Sem pelo menos 2, a sugestão some.
const carousel = computed(() => lastCarouselProducts(messages.value))
const canCompare = computed(() => carousel.value.length >= COMPARE_MIN)
const visibleSuggestions = computed(() =>
  suggestions.value.filter(s => !(s.kind === 'action' && s.id === 'compare') || canCompare.value),
)

// Com mais de 3 perfumes, a pessoa escolhe quais comparar.
const choosing = ref(false)

function onSuggestion(suggestion: Suggestion) {
  if (suggestion.kind === 'action') {
    if (suggestion.id !== 'compare') return
    if (carousel.value.length > COMPARE_MAX) choosing.value = true
    else onSubmit(compareMessage(carousel.value))
    return
  }
  onSubmit(suggestion.prompt ?? suggestion.label)
}

function onCompare(products: ProductSummary[]) {
  choosing.value = false
  onSubmit(compareMessage(products))
}

async function onSubmit(value: string) {
  if (!online.value) return // sem conexão o texto fica onde está
  const done = send(value)
  // O envio otimista já aconteceu: se há resposta aberta, o texto foi aceito.
  if (isBusy.value) text.value = ''
  composer.value?.focus()
  await done
  composer.value?.focus()
}
</script>

<template>
  <div
    v-if="conversation"
    class="conversa"
  >
    <h1 class="visually-hidden">
      {{ conversation.title || 'Nova conversa' }}
    </h1>
    <ConversationThread
      :messages="messages"
      :scroll-key="id"
      @retry="retry($event)"
      @continue="resume($event)"
      @stop="stop()"
    />
    <div class="conversa__composer">
      <ConversationComparePicker
        v-if="choosing && suggestions.length"
        :products="carousel"
        @compare="onCompare"
        @cancel="choosing = false"
      />
      <ConversationSuggestions
        v-else
        :items="visibleSuggestions"
        @select="onSuggestion"
      />
      <ConversationOfflineNotice v-if="!online" />
      <ConversationComposer
        ref="composer"
        v-model="text"
        :disabled="!online"
        :state="composerState"
        @submit="onSubmit"
        @stop="stop"
      />
    </div>
  </div>
</template>

<style scoped>
/* A thread rola por dentro; o composer fica sempre visível, sem cobrir o conteúdo. */
.conversa {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - var(--fg-header-height));
}

.conversa__composer {
  width: 100%;
  max-width: var(--fg-width-thread);
  padding-block: var(--fg-space-2) var(--fg-space-4);
  margin-inline: auto;
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
}
</style>
