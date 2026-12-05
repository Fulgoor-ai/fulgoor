<script setup lang="ts">
import type { Message } from '#conversation/types/message'
import { resolvePart } from './parts/registry'

const props = defineProps<{ message: Message }>()

const emit = defineEmits<{
  /** A pessoa pediu para tentar de novo a partir desta mensagem. */
  retry: [messageId: string]
  /** Seguir do ponto em que a resposta parou. */
  continue: [messageId: string]
  /** A pessoa desistiu de esperar a resposta lenta. */
  stop: []
}>()

const isUser = computed(() => props.message.role === 'user')
const isOpen = computed(() => props.message.status === 'pending' || props.message.status === 'streaming')
// Resposta que parou no meio oferece "Continuar"; falha sem nada recebido, "Tentar de novo".
const canContinue = computed(() => !isUser.value && props.message.parts.length > 0)
const retryLabel = computed(() => (canContinue.value ? 'Continuar' : 'Tentar de novo'))

function onRetry() {
  if (canContinue.value) emit('continue', props.message.id)
  else emit('retry', props.message.id)
}
const showTyping = computed(() => props.message.status === 'pending' && props.message.parts.length === 0)

// Tipo que esta versão não conhece (backend mais novo): some em silêncio, a thread segue.
const parts = computed(() => props.message.parts.flatMap((part, index) => {
  const component = resolvePart(part.type)
  if (!component) {
    console.warn(`[conversa] parte desconhecida ignorada: "${part.type}"`)
    return []
  }
  return [{ key: index, component, part, rich: part.type !== 'text' }]
}))

const textParts = computed(() => parts.value.filter(p => !p.rich))
const richParts = computed(() => parts.value.filter(p => p.rich))
</script>

<template>
  <article
    class="message"
    :class="[isUser ? 'message--user' : 'message--assistant', { 'message--rich': richParts.length }]"
    :data-message-id="message.id"
    :aria-busy="isOpen || undefined"
  >
    <UiAvatar
      v-if="!isUser"
      size="sm"
      class="message__avatar"
    />
    <div class="message__content">
      <h2 class="visually-hidden">
        {{ isUser ? 'Você disse' : 'Fulgoor' }}
      </h2>

      <div
        v-if="showTyping || textParts.length"
        class="message__bubble"
      >
        <ConversationTypingIndicator
          v-if="showTyping"
          @stop="emit('stop')"
        />
        <component
          :is="item.component"
          v-for="item in textParts"
          :key="item.key"
          :part="item.part"
        />
      </div>

      <!-- Partes ricas (cards, comparação) não vão na bolha: ocupam a largura da coluna. -->
      <component
        :is="item.component"
        v-for="item in richParts"
        :key="item.key"
        :part="item.part"
      />

      <p
        v-if="message.stopped"
        class="message__note"
      >
        Resposta interrompida
      </p>

      <div
        v-if="message.status === 'error' && message.error"
        class="message__error"
        role="alert"
      >
        <p class="message__error-text">
          {{ message.error.message }}
        </p>
        <button
          v-if="message.error.retryable"
          type="button"
          class="message__retry"
          @click="onRetry"
        >
          <UiIcon
            name="lucide:rotate-cw"
            aria-hidden="true"
          />
          {{ retryLabel }}
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.message {
  display: flex;
  width: 100%;
  max-width: var(--fg-width-thread);
  margin-inline: auto;
  gap: var(--fg-space-2);
  align-items: flex-start;
  animation: message-in var(--fg-duration-base) var(--fg-ease-enter) both;
}

.message--user {
  justify-content: flex-end;
}

.message__avatar {
  margin-block-start: var(--fg-space-1);
}

.message__content {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  min-width: 0;
  max-width: var(--fg-bubble-max-width);
}

.message--user .message__content {
  align-items: flex-end;
}

.message__bubble {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-3) var(--fg-space-4);
  line-height: var(--fg-line-height-normal);
  border-radius: var(--fg-radius-xl);
}

.message--assistant .message__bubble {
  color: var(--fg-bubble-assistant-fg);
  background-color: var(--fg-bubble-assistant-bg);
  backdrop-filter: blur(var(--fg-blur-glass));
  border-end-start-radius: var(--fg-radius-sm);
}

.message--user .message__bubble {
  color: var(--fg-bubble-user-fg);
  background-color: var(--fg-bubble-user-bg);
  border-end-end-radius: var(--fg-radius-sm);
}

.message__note {
  margin: 0;
  font-size: var(--fg-font-size-xs);
  color: var(--fg-text-secondary);
}

.message__error {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  align-items: center;
}

.message__error-text {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.message__retry {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  cursor: pointer;
  background-color: var(--fg-action-soft-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
}

/* Com carrossel, a mensagem ganha a largura de partes ricas (desktop). */
.message--rich {
  max-width: var(--fg-width-rich);
}

.message--rich .message__content {
  flex: 1;
  max-width: 100%;
}

/* Entrada: só opacity e transform */
@keyframes message-in {
  from {
    opacity: 0;
    transform: translateY(var(--fg-space-2));
  }

  to {
    opacity: 1;
    transform: none;
  }
}
</style>
