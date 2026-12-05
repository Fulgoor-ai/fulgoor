<script setup lang="ts">
/** Texto de várias linhas. Atributos caem no <textarea>. */
defineProps<{ invalid?: boolean }>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <textarea
    v-model="model"
    class="textarea"
    :class="{ 'textarea--invalid': invalid }"
    :aria-invalid="invalid || undefined"
  />
</template>

<style scoped>
.textarea {
  width: 100%;
  min-height: calc(var(--fg-tap-target) * 2);
  padding: var(--fg-space-2) var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-input-font-size);
  line-height: var(--fg-line-height-normal);
  color: var(--fg-text-primary);
  resize: vertical;
  background-color: var(--fg-surface-raised);
  border: var(--fg-border-width-thin) solid var(--fg-border-strong);
  border-radius: var(--fg-radius-lg);
}

.textarea:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.textarea--invalid {
  border-color: var(--fg-text-danger);
}
</style>
