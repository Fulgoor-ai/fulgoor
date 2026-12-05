<script setup lang="ts">
/**
 * Campo de mensagem da conversa.
 *
 * Não se fixa sozinho: o pai decide a posição (ex.: `position: sticky;
 * bottom: 0`) e soma `var(--fg-safe-bottom)` ao padding do contêiner fixo.
 * Classes passadas pelo pai caem no <form> raiz.
 *
 * Não limpa o texto ao enviar: o pai limpa (`v-model`) quando o envio der certo,
 * para nunca perder o que a pessoa escreveu.
 */
const props = withDefaults(defineProps<{
  /** idle = pronto · sending = aguardando o servidor · streaming = resposta chegando */
  state?: 'idle' | 'sending' | 'streaming'
  /** Envio indisponível (ex.: sem conexão). O texto continua editável e preservado. */
  disabled?: boolean
  /** Nome acessível do campo. */
  label?: string
  /** Exemplos usados como placeholder; alternam a cada envio. */
  placeholders?: readonly string[]
}>(), {
  state: 'idle',
  label: 'Mensagem para o Fulgoor',
  placeholders: () => [
    'Gosto de perfumes frescos, marcantes para a academia',
    'Quero algo doce e aveludado para usar à noite',
    'Um perfume árabe que dure o dia todo no trabalho',
  ],
})

const text = defineModel<string>({ default: '' })

const emit = defineEmits<{
  submit: [text: string]
  stop: []
}>()

// Toque ou tela estreita: Enter quebra linha e só o botão envia.
const isMobile = useMediaQuery('(pointer: coarse), (max-width: 767.98px)')

const textarea = ref<HTMLTextAreaElement | null>(null)
const placeholderIndex = ref(0)
const placeholder = computed(() => props.placeholders[placeholderIndex.value % props.placeholders.length] ?? '')

const trimmed = computed(() => text.value.trim())
const canSend = computed(() => !props.disabled && props.state === 'idle' && trimmed.value.length > 0)

function submit() {
  if (!canSend.value) return
  emit('submit', trimmed.value)
  placeholderIndex.value++
}

function stop() {
  if (props.state === 'streaming') emit('stop')
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (props.state === 'streaming') {
      event.preventDefault()
      stop()
    }
    return
  }
  // isComposing: Enter que confirma acento/IME não é envio.
  if (event.key !== 'Enter' || event.shiftKey || event.isComposing || isMobile.value) return
  event.preventDefault()
  submit()
}

// Cresce com o conteúdo até o max-height do CSS (5 linhas); depois rola por dentro.
function resize() {
  const el = textarea.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

watch(text, () => nextTick(resize))
onMounted(resize)

defineExpose({ focus: () => textarea.value?.focus() })
</script>

<template>
  <form
    class="composer"
    @submit.prevent="submit"
  >
    <textarea
      ref="textarea"
      v-model="text"
      class="composer__input"
      rows="1"
      :aria-label="label"
      :placeholder="placeholder"
      autocomplete="off"
      enterkeyhint="send"
      @keydown="onKeydown"
    />
    <div class="composer__actions">
      <button
        v-if="state === 'streaming'"
        type="button"
        class="composer__send composer__send--stop"
        aria-label="Parar resposta"
        @click="stop"
      >
        <UiIcon name="lucide:square" />
        <span class="composer__send-text">Parar</span>
      </button>
      <button
        v-else
        type="submit"
        class="composer__send"
        aria-label="Enviar mensagem"
        :disabled="!canSend"
        :aria-busy="state === 'sending' || undefined"
      >
        <UiIcon name="lucide:arrow-up" />
      </button>
    </div>
  </form>
</template>

<style scoped>
.composer {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  width: 100%;
  min-height: var(--fg-composer-min-height);
  padding: var(--fg-space-4);
  background-color: var(--fg-composer-bg);
  border-radius: var(--fg-composer-radius);
  box-shadow: var(--fg-shadow-md);
}

.composer:focus-within {
  box-shadow: var(--fg-composer-shadow-focus);
}

.composer__input {
  flex: 1;
  width: 100%;
  max-height: var(--fg-composer-input-max-height);
  padding: 0;
  overflow-y: auto;
  font-family: inherit;

  /* ≥16px efetivos: o iOS dá zoom em campos com fonte menor. */
  font-size: var(--fg-composer-font-size);
  line-height: var(--fg-line-height-normal);
  color: var(--fg-text-primary);
  resize: none;
  background: transparent;
  border: 0;
}

.composer__input::placeholder {
  color: var(--fg-text-placeholder);
}

/* O anel de foco fica no contêiner (focus-within). */
.composer__input:focus-visible {
  box-shadow: none;
}

.composer__actions {
  display: flex;
  justify-content: flex-end;
}

.composer__send {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
  justify-content: center;
  min-width: var(--fg-tap-target);
  height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font-family: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-send-fg);
  background: var(--fg-send-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
  box-shadow: var(--fg-shadow-glow);
  transition:
    opacity var(--fg-duration-fast) var(--fg-ease-standard),
    transform var(--fg-duration-fast) var(--fg-ease-standard);
  -webkit-tap-highlight-color: transparent;
}

.composer__send:active:not([disabled]) {
  transform: scale(0.96);
}

.composer__send[disabled] {
  cursor: not-allowed;
  box-shadow: none;
  opacity: 0.5;
}

.composer__send[aria-busy] {
  cursor: progress;
}

.composer__send > .icon {
  font-size: var(--fg-font-size-xl);
}

.composer__send--stop > .icon {
  font-size: var(--fg-font-size-md);
}
</style>
