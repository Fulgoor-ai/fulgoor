<script setup lang="ts">
import { MESSAGE_MAX_LENGTH } from '#conversation/schemas/message'
import type { MessagePart, MoodOption, Suggestion } from '#conversation/types/message'

useSeoMeta({ title: 'Fulgoor — seu próximo perfume ainda é uma descoberta' })
definePageMeta({ pageTransition: { name: 'fade', mode: 'out-in' } })

const route = useRoute()
const store = useConversationStore()

// `?q=` preenche o composer (ex.: "Adicionar outra" do kit), sem enviar sozinho.
const text = ref(typeof route.query.q === 'string' ? route.query.q : '')
const composer = ref<{ focus: () => void } | null>(null)

const moodPart: Extract<MessagePart, { type: 'mood-picker' }> = {
  type: 'mood-picker',
  options: [
    { id: 'frescor', label: 'Frescor', description: 'Leve, limpo, para o calor', prompt: 'Quero um perfume com frescor, leve e limpo' },
    { id: 'intensidade', label: 'Intensidade', description: 'Marcante, que dura o dia todo', prompt: 'Quero um perfume intenso e marcante' },
    { id: 'personalidade', label: 'Personalidade', description: 'Diferente, que chama atenção', prompt: 'Quero um perfume com personalidade, que seja diferente' },
  ],
}

// Atalhos de primeira mensagem. Sem "Perfumes alemães": o foco é perfumaria árabe.
const shortcuts: Suggestion[] = [
  { id: 'dia', label: 'Fresco para o dia a dia', prompt: 'Quero um perfume fresco para o dia a dia' },
  { id: 'noite', label: 'Doce para a noite', prompt: 'Quero um perfume doce para usar à noite' },
  { id: 'trabalho', label: 'Marcante para o trabalho', prompt: 'Quero um perfume marcante para o trabalho' },
  { id: 'presente', label: 'Para presentear', prompt: 'Quero um perfume para dar de presente' },
]

/** Primeiro envio: cria a conversa, manda a mensagem e abre a thread (a resposta segue chegando). */
async function start(value: string) {
  const message = value.trim()
  if (!message || message.length > MESSAGE_MAX_LENGTH) return
  const id = store.create()
  void store.send(id, message)
  await navigateTo(`/conversa/${id}`)
}

const onMood = (option: MoodOption) => start(option.prompt)
const onShortcut = (item: Suggestion) => start(item.prompt ?? item.label)
</script>

<template>
  <div class="home">
    <!-- Primeira tela: o composer fica embaixo, onde ele estará na conversa. -->
    <div class="home__first">
      <section class="home__hero">
        <h1 class="home__title">
          Seu próximo perfume ainda é uma <em>descoberta</em>
        </h1>
        <p class="home__subtitle">
          Uma forma fácil e confiável de achar a sua fragrância árabe mais marcante.
        </p>
      </section>

      <div class="home__ask">
        <UiAvatar size="sm" />
        <p class="home__bubble">
          Como você gostaria de se sentir com seu próximo perfume?
        </p>
      </div>

      <ConversationPartsMoodPicker
        :part="moodPart"
        @select="onMood"
      />

      <ConversationSuggestions
        :items="shortcuts"
        @select="onShortcut"
      />

      <div class="home__composer">
        <ConversationComposer
          ref="composer"
          v-model="text"
          @submit="start"
        />
      </div>
    </div>

    <HowItWorks />
  </div>
</template>

<style scoped>
.home {
  width: 100%;
  max-width: var(--fg-width-thread);
  margin-inline: auto;
}

.home__first {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
  min-height: calc(100dvh - var(--fg-header-height));
  padding-block-end: var(--fg-space-4);
}

.home__hero {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  padding-block: var(--fg-space-6) var(--fg-space-2);
}

.home__title {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
  line-height: var(--fg-line-height-tight);
}

.home__title em {
  font-weight: var(--fg-font-weight-extrabold);
}

.home__subtitle {
  margin: 0;
  color: var(--fg-text-secondary);
}

.home__ask {
  display: flex;
  gap: var(--fg-space-2);
  align-items: flex-start;
}

.home__bubble {
  max-width: var(--fg-bubble-max-width);
  padding: var(--fg-space-3) var(--fg-space-4);
  margin: 0;
  line-height: var(--fg-line-height-normal);
  color: var(--fg-bubble-assistant-fg);
  background-color: var(--fg-bubble-assistant-bg);
  backdrop-filter: blur(var(--fg-blur-glass));
  border-radius: var(--fg-radius-xl);
  border-end-start-radius: var(--fg-radius-sm);
}

.home__composer {
  margin-block-start: auto;
}
</style>
