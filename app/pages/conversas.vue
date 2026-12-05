<script setup lang="ts">
useSeoMeta({ title: 'Minhas conversas — Fulgoor' })

const store = useConversationStore()

// Só conversas com mensagem; antes de hidratar não dá para saber se há alguma.
const conversations = computed(() => store.list.filter(c => c.messages.length > 0))
const loading = computed(() => !store.hydrated)

const announcement = ref('')
function remove(id: string) {
  store.remove(id)
  forgetScroll(id)
  announcement.value = 'Conversa apagada.'
}
</script>

<template>
  <div class="conversas">
    <h1 class="conversas__title">
      Minhas conversas
    </h1>

    <div
      v-if="loading"
      class="conversas__loading"
      aria-busy="true"
    >
      <UiSkeleton shape="text" />
    </div>

    <section
      v-else-if="!conversations.length"
      class="conversas__empty"
    >
      <p class="conversas__empty-text">
        Você ainda não tem conversas neste aparelho.
      </p>
      <UiButton to="/">
        Começar uma conversa
      </UiButton>
    </section>

    <ConversationList
      v-else
      :conversations="conversations"
      @remove="remove"
    />

    <p
      class="visually-hidden"
      role="status"
      aria-live="polite"
    >
      {{ announcement }}
    </p>
  </div>
</template>

<style scoped>
.conversas {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
  width: 100%;
  max-width: var(--fg-width-thread);
  padding-block: var(--fg-space-4) var(--fg-space-12);
  margin-inline: auto;
}

.conversas__title {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
}

.conversas__empty {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  align-items: flex-start;
  padding-block: var(--fg-space-8);
}

.conversas__empty-text {
  margin: 0;
  color: var(--fg-text-secondary);
}
</style>
