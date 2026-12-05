<script setup lang="ts">
/**
 * "Quero ser avisado": entrada na lista de interesse de uma apresentação.
 * Sem cobrança. Consentimento explícito (caixa desmarcada). Erro de rede
 * mantém o que a pessoa digitou.
 */
const props = defineProps<{
  presentationId: string
  /** Ex.: "Decant de 5 ml". Só para o leitor de tela. */
  presentationLabel: string
}>()

const contact = ref('')
const consent = ref(false)
const status = ref<'idle' | 'sending' | 'done'>('idle')
const error = ref('')

const contactId = useId()
const consentId = useId()
const errorId = useId()

async function submit() {
  error.value = ''
  if (contact.value.trim().length < 3) {
    error.value = 'Informe um e-mail ou WhatsApp.'
    return
  }
  if (!consent.value) {
    error.value = 'É preciso aceitar o contato para entrar na lista.'
    return
  }
  status.value = 'sending'
  try {
    await $fetch(`/api/catalog/presentations/${props.presentationId}/interest`, {
      method: 'POST',
      body: { contact: contact.value.trim(), consent: true },
    })
    status.value = 'done'
  }
  catch (err) {
    status.value = 'idle'
    const code = (err as { statusCode?: number }).statusCode
    error.value = code === 404 || code === 400 || code === 422
      ? 'Não conseguimos registrar seu aviso. Confira os dados e tente de novo.'
      : 'Sem conexão no momento. Seus dados continuam aqui, tente de novo.'
  }
}
</script>

<template>
  <p
    v-if="status === 'done'"
    class="interest__done"
    role="status"
  >
    <UiIcon
      name="lucide:check"
      aria-hidden="true"
    />
    Pronto! Avisamos quando o lote fechar.
  </p>

  <form
    v-else
    class="interest"
    novalidate
    :aria-label="`Quero ser avisado: ${presentationLabel}`"
    @submit.prevent="submit"
  >
    <div class="interest__field">
      <label
        :for="contactId"
        class="interest__label"
      >E-mail ou WhatsApp</label>
      <input
        :id="contactId"
        v-model="contact"
        class="interest__input"
        type="text"
        inputmode="email"
        autocomplete="email"
        :aria-invalid="error && contact.trim().length < 3 ? 'true' : undefined"
        :aria-describedby="error ? errorId : undefined"
      >
    </div>

    <label
      :for="consentId"
      class="interest__consent"
    >
      <input
        :id="consentId"
        v-model="consent"
        type="checkbox"
        class="interest__check"
      >
      <span>Aceito receber um contato quando este perfume estiver disponível. Não há cobrança.</span>
    </label>

    <p
      v-if="error"
      :id="errorId"
      class="interest__error"
      role="alert"
    >
      {{ error }}
    </p>

    <UiButton
      type="submit"
      block
      :loading="status === 'sending'"
    >
      Avisar quando fechar o lote
    </UiButton>
  </form>
</template>

<style scoped>
.interest {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
}

.interest__field {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
}

.interest__label {
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-medium);
}

.interest__input {
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;

  /* ≥16px: o iOS dá zoom em campos com fonte menor. */
  font-size: var(--fg-input-font-size);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-raised);
  border: var(--fg-border-width-thin) solid var(--fg-border-strong);
  border-radius: var(--fg-radius-lg);
}

.interest__input:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.interest__consent {
  display: flex;
  gap: var(--fg-space-2);
  align-items: flex-start;
  min-height: var(--fg-tap-target);
  font-size: var(--fg-font-size-sm);
  line-height: var(--fg-line-height-snug);
  color: var(--fg-text-secondary);
}

.interest__check {
  flex: none;
  margin-block-start: var(--fg-space-1);
  accent-color: var(--fg-border-accent);
}

.interest__error {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-danger);
}

.interest__done {
  display: flex;
  gap: var(--fg-space-2);
  align-items: center;
  margin: 0;
  font-weight: var(--fg-font-weight-medium);
  color: var(--fg-text-success);
}
</style>
