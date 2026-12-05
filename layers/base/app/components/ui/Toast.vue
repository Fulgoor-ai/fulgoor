<script setup lang="ts">
import type { ToastAction } from '../../composables/useToast'

defineProps<{
  message: string
  detail?: string
  icon?: `lucide:${string}`
  actions?: readonly ToastAction[]
}>()

const emit = defineEmits<{
  /** Uma ação foi tocada (o aviso se fecha em seguida). */
  action: [action: ToastAction]
}>()
</script>

<template>
  <div class="toast">
    <UiIcon
      v-if="icon"
      :name="icon"
      class="toast__icon"
      aria-hidden="true"
    />
    <div class="toast__text">
      <p class="toast__message">
        {{ message }}
      </p>
      <p
        v-if="detail"
        class="toast__detail"
      >
        {{ detail }}
      </p>
    </div>
    <div
      v-if="actions?.length"
      class="toast__actions"
    >
      <button
        v-for="(action, index) in actions"
        :key="action.label"
        type="button"
        class="toast__action"
        :class="{ 'toast__action--primary': index === 0 && actions.length > 1 }"
        @click="emit('action', action)"
      >
        {{ action.label }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.toast {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--fg-space-2) var(--fg-space-3);
  align-items: center;
  padding: var(--fg-space-3) var(--fg-space-4);
  color: var(--fg-text-on-inverse);
  background-color: var(--fg-surface-inverse);
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-md);
  animation: toast-in var(--fg-duration-base) var(--fg-ease-enter) both;
}

/* Sem ícone, o texto ocupa a linha toda. */
.toast:not(:has(.toast__icon)) {
  grid-template-columns: 1fr;
}

.toast__icon {
  font-size: var(--fg-font-size-xl);
  color: var(--fg-toast-icon);
}

.toast__text {
  min-width: 0;
}

.toast__message {
  margin: 0;
  font-size: var(--fg-font-size-md);
  font-weight: var(--fg-font-weight-semibold);
}

.toast__detail {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-toast-detail);
  overflow-wrap: anywhere;
}

/* Ações numa linha própria, com o mesmo peso e alvo de toque cheio. */
.toast__actions {
  display: flex;
  gap: var(--fg-space-2);
  grid-column: 1 / -1;
}

.toast__action {
  flex: 1;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: inherit;
  cursor: pointer;
  background: none;
  border: var(--fg-border-width-thin) solid var(--fg-toast-action-border);
  border-radius: var(--fg-radius-pill);
}

.toast__action--primary {
  color: var(--fg-surface-inverse);
  background-color: var(--fg-text-on-inverse);
  border-color: var(--fg-text-on-inverse);
}

.toast__action:focus-visible {
  box-shadow: var(--fg-focus-ring);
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
