<template>
  <button
    type="button"
    class="new-messages"
  >
    <UiIcon
      name="lucide:arrow-down"
      aria-hidden="true"
    />
    Novas mensagens
  </button>
</template>

<style scoped>
.new-messages {
  display: inline-flex;
  gap: var(--fg-space-2);
  align-items: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-4);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-bubble-user-fg);
  cursor: pointer;
  background-color: var(--fg-bubble-user-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
  box-shadow: var(--fg-shadow-md);
}
</style>
