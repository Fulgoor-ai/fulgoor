<script setup lang="ts">
defineProps<{
  count: number
  capacity: number
}>()
</script>

<template>
  <aside
    class="summary"
    aria-label="Resumo do kit"
  >
    <p class="summary__count">
      <strong>{{ count }} de {{ capacity }}</strong> perfumes no seu kit
    </p>
    <UiButton
      to="/kit/pagamento"
      size="lg"
    >
      Revisar e pagar
    </UiButton>
    <span class="summary__safe" />
  </aside>
</template>

<style scoped>
/* Mobile: barra fixa no rodapé, acima da safe area */
.summary {
  position: fixed;
  inset-inline: 0;
  inset-block-end: 0;
  z-index: var(--fg-z-composer);
  display: flex;
  gap: var(--fg-space-3);
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  padding: var(--fg-space-3) var(--fg-gutter-end) var(--fg-space-3) var(--fg-gutter-start);
  background-color: var(--fg-surface-raised);
  box-shadow: var(--fg-shadow-md);
}

.summary__safe {
  flex-basis: 100%;
  height: var(--fg-safe-bottom);
}

.summary__count {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.summary__count strong {
  color: var(--fg-text-primary);
}

/* Desktop: resumo fixo à direita */
@media (width >= 1024px) {
  .summary {
    position: sticky;
    inset-block: calc(var(--fg-header-height) + var(--fg-space-4)) auto;
    inset-inline: auto;
    flex-direction: column;
    align-items: stretch;
    padding: var(--fg-space-5);
    border-radius: var(--fg-radius-xl);
  }
}
</style>
