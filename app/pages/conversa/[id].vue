<script setup lang="ts">
import type { Suggestion } from '#conversation/types/message'

definePageMeta({ pageTransition: { name: 'fade', mode: 'out-in' } })

const route = useRoute()
const id = computed(() => String(route.params.id))

const { conversation, messages, isBusy, send, stop, retry } = useConversation(id)

useSeoMeta({ title: () => conversation.value?.title ? `${conversation.value.title} — Fulgoor` : 'Conversa — Fulgoor' })

// Conversa que não existe neste aparelho: volta para o começo. Só no cliente
// (o servidor não conhece as conversas, elas ficam no localStorage).
onMounted(() => {
  if (!conversation.value) navigateTo('/', { replace: true })
})

providePartActions({ send: value => onSubmit(value) })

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

function onSuggestion(suggestion: Suggestion) {
  if (suggestion.kind === 'action') {
    // TODO: "Comparar fragrâncias" e outras ações entram com a issue de comparação.
    return
  }
  onSubmit(suggestion.prompt ?? suggestion.label)
}

async function onSubmit(value: string) {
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
    <ConversationThread
      :messages="messages"
      :scroll-key="id"
      @retry="retry($event)"
    />
    <div class="conversa__composer">
      <ConversationSuggestions
        :items="suggestions"
        @select="onSuggestion"
      />
      <ConversationComposer
        ref="composer"
        v-model="text"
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
