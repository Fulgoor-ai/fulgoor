<script setup lang="ts">
/**
 * Rótulo + controle + dica + erro, com os ids ligados (`for`, `aria-describedby`, `aria-invalid`).
 * O controle entra no slot e recebe `{ id, describedby, invalid }`.
 */
defineProps<{
  label: string
  /** Texto de ajuda abaixo do campo. */
  hint?: string
  /** Mensagem de erro. Ao existir, o campo fica inválido. */
  error?: string
}>()

defineSlots<{
  default?: (props: { id: string, describedby: string | undefined, invalid: boolean }) => unknown
}>()

const id = useId()
</script>

<template>
  <div class="field">
    <label
      :for="id"
      class="field__label"
    >{{ label }}</label>
    <slot
      :id="id"
      :describedby="error ? `${id}-error` : hint ? `${id}-hint` : undefined"
      :invalid="!!error"
    />
    <p
      v-if="hint"
      :id="`${id}-hint`"
      class="field__hint"
    >
      {{ hint }}
    </p>
    <p
      v-if="error"
      :id="`${id}-error`"
      class="field__error"
      role="alert"
    >
      {{ error }}
    </p>
  </div>
</template>

<style scoped>
.field {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  min-width: 0;
}

.field__label {
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-medium);
  color: var(--fg-text-primary);
}

.field__hint,
.field__error {
  margin: 0;
  font-size: var(--fg-font-size-xs);
}

.field__hint {
  color: var(--fg-text-secondary);
}

.field__error {
  color: var(--fg-text-danger);
}
</style>
