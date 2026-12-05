<script setup lang="ts">
/** Escolha entre opções. Atributos caem no <select>. */
defineProps<{
  options: ReadonlyArray<{ value: string, label: string }>
  invalid?: boolean
}>()
const model = defineModel<string>({ default: '' })
</script>

<template>
  <select
    v-model="model"
    class="select"
    :class="{ 'select--invalid': invalid }"
    :aria-invalid="invalid || undefined"
  >
    <option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
    >
      {{ option.label }}
    </option>
  </select>
</template>

<style scoped>
.select {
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

.select:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.select--invalid {
  border-color: var(--fg-text-danger);
}
</style>
