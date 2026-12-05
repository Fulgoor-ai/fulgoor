<template>
  <p
    class="offline"
    role="status"
    aria-live="polite"
  >
    <UiIcon
      name="lucide:wifi-off"
      aria-hidden="true"
    />
    <span>
      <strong>Sem conexão.</strong>
      Você pode escrever, mas só envia quando a internet voltar.
    </span>
  </p>
</template>

<style scoped>
.offline {
  display: flex;
  gap: var(--fg-space-2);
  align-items: center;
  padding: var(--fg-space-2) var(--fg-space-3);
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-accent);
  border-radius: var(--fg-radius-lg);
}
</style>
