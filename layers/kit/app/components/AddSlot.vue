<script setup lang="ts">
const emit = defineEmits<{
  /** A pessoa quer mais uma opção. Quem decide para onde ir é a página. */
  add: []
}>()
</script>

<template>
  <UiCard
    surface="sunken"
    padding="md"
    class="slot"
  >
    <button
      type="button"
      class="slot__button"
      @click="emit('add')"
    >
      <UiIcon
        name="lucide:plus"
        aria-hidden="true"
      />
      Adicionar outra
    </button>
  </UiCard>
</template>

<style scoped>
.slot {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: var(--fg-kit-slot-min-height);
  border: var(--fg-border-width-dashed) dashed var(--fg-border-accent);
}

.slot__button {
  display: inline-flex;
  gap: var(--fg-space-2);
  align-items: center;
  justify-content: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-4);
  font: inherit;
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-accent);
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--fg-radius-pill);
}
</style>
