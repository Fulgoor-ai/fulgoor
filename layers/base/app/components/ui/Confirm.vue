<script setup lang="ts">
/**
 * Confirmação em <dialog> nativo (foco preso, Esc cancela, fundo inerte).
 * `v-model:open` abre e fecha; `confirm` e `cancel` dizem o que a pessoa escolheu.
 */
withDefaults(defineProps<{
  title: string
  /** Explica a consequência. */
  text?: string
  confirmLabel?: string
  cancelLabel?: string
}>(), {
  text: undefined,
  confirmLabel: 'Confirmar',
  cancelLabel: 'Cancelar',
})

const open = defineModel<boolean>('open', { default: false })

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()

const dialog = ref<HTMLDialogElement | null>(null)

function sync(value: boolean) {
  const el = dialog.value
  if (!el) return
  if (value && !el.open) {
    if (typeof el.showModal === 'function') el.showModal()
    else el.setAttribute('open', '')
  }
  else if (!value && el.open) {
    if (typeof el.close === 'function') el.close()
    else el.removeAttribute('open')
  }
}

watch(open, sync, { flush: 'post' })
onMounted(() => sync(open.value))

function cancel() {
  if (!open.value) return
  open.value = false
  emit('cancel')
}

function confirm() {
  open.value = false
  emit('confirm')
}
</script>

<template>
  <dialog
    ref="dialog"
    class="confirm"
    :aria-label="title"
    @close="cancel"
    @cancel.prevent="cancel"
  >
    <div class="confirm__content">
      <h2 class="confirm__title">
        {{ title }}
      </h2>
      <p
        v-if="text"
        class="confirm__text"
      >
        {{ text }}
      </p>
      <div class="confirm__actions">
        <UiButton
          variant="ghost"
          @click="cancel"
        >
          {{ cancelLabel }}
        </UiButton>
        <UiButton @click="confirm">
          {{ confirmLabel }}
        </UiButton>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.confirm {
  width: min(100% - var(--fg-space-8), var(--fg-dialog-width));
  padding: 0;
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-raised);
  border: 0;
  border-radius: var(--fg-radius-xl);
  box-shadow: var(--fg-shadow-md);
}

.confirm::backdrop {
  background-color: var(--fg-overlay-scrim);
}

.confirm__content {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-5);
}

.confirm__title {
  margin: 0;
  font-size: var(--fg-font-size-lg);
  font-weight: var(--fg-font-weight-semibold);
}

.confirm__text {
  margin: 0;
  line-height: var(--fg-line-height-normal);
  color: var(--fg-text-secondary);
}

.confirm__actions {
  display: flex;
  gap: var(--fg-space-2);
  justify-content: flex-end;
}
</style>
