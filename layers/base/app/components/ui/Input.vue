<script setup lang="ts">
/** Campo de uma linha. Atributos (`id`, `type`, `inputmode`, `aria-*`…) caem no <input>. */
defineProps<{ invalid?: boolean }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <input
    v-model="model"
    class="input"
    :class="{ 'input--invalid': invalid }"
    :aria-invalid="invalid || undefined"
  >
</template>

<style scoped>
.input {
  width: 100%;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-input-font-size);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-raised);
  border: var(--fg-border-width-thin) solid var(--fg-border-strong);
  border-radius: var(--fg-radius-lg);
}

.input::placeholder {
  color: var(--fg-text-placeholder);
}

.input:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.input--invalid {
  border-color: var(--fg-text-danger);
}

.input:disabled {
  color: var(--fg-text-secondary);
  background-color: var(--fg-surface-sunken);
}
</style>
