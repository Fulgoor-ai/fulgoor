<script setup lang="ts">
import type { ToastAction, ToastItem } from '../../composables/useToast'

const { toasts, dismiss } = useToast()

function onAction(toast: ToastItem, action: ToastAction) {
  dismiss(toast.id)
  action.onClick()
}
</script>

<template>
  <!-- Região sempre montada: o leitor de tela anuncia o que entra, sem mover o foco. -->
  <div
    class="toasts"
    role="status"
    aria-live="polite"
  >
    <UiToast
      v-for="toast in toasts"
      :key="toast.id"
      :message="toast.message"
      :detail="toast.detail"
      :icon="toast.icon"
      :actions="toast.actions"
      @action="onAction(toast, $event)"
    />
  </div>
</template>

<style scoped>
/* Mobile: acima do composer. Desktop: na base da coluna central. */
.toasts {
  position: fixed;
  inset-inline: var(--fg-gutter-start) var(--fg-gutter-end);
  inset-block-end: var(--fg-toast-bottom);
  z-index: var(--fg-z-toast);
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  max-width: var(--fg-width-thread);
  margin-inline: auto;
  pointer-events: none;
}

.toasts > * {
  pointer-events: auto;
}
</style>
