<script setup lang="ts">
import type { ToastAction } from '../../composables/useToast'

defineProps<{
  message: string
  actions?: readonly ToastAction[]
}>()

const emit = defineEmits<{
  /** Uma ação foi tocada (o aviso se fecha em seguida). */
  action: [action: ToastAction]
}>()
</script>

<template>
  <div class="toast">
    <p class="toast__message">
      {{ message }}
    </p>
    <div
      v-if="actions?.length"
      class="toast__actions"
    >
      <button
        v-for="action in actions"
        :key="action.label"
        type="button"
        class="toast__action"
        @click="emit('action', action)"
      >
        {{ action.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2) var(--fg-space-4);
  align-items: center;
  justify-content: space-between;
  padding: var(--fg-space-2) var(--fg-space-4);
  color: var(--fg-text-on-inverse);
  background-color: var(--fg-surface-inverse);
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-md);
  animation: toast-in var(--fg-duration-base) var(--fg-ease-enter) both;
}

.toast__message {
  margin: 0;
  font-size: var(--fg-font-size-sm);
}

.toast__actions {
  display: flex;
  gap: var(--fg-space-1);
}

.toast__action {
  min-width: var(--fg-tap-target);
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: inherit;
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: var(--fg-radius-pill);
  text-decoration: underline;
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(var(--fg-space-2));
  }

  to {
    opacity: 1;
    transform: none;
  }
}
</style>
