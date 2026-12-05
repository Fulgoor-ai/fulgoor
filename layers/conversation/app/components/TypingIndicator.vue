<script setup lang="ts">
/** Depois deste tempo sem resposta, o indicador avisa e oferece parar. */
const SLOW_AFTER_MS = 10_000

const emit = defineEmits<{ stop: [] }>()

const slow = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

onMounted(() => {
  timer = setTimeout(() => (slow.value = true), SLOW_AFTER_MS)
})
onBeforeUnmount(() => clearTimeout(timer))
</script>

<template>
  <span class="typing">
    <span
      role="status"
      class="typing__status"
    >
      <span class="visually-hidden">{{ slow ? 'Ainda pensando…' : 'Fulgoor está respondendo…' }}</span>
      <span
        v-for="n in 3"
        :key="n"
        class="typing__dot"
        aria-hidden="true"
      />
    </span>
    <template v-if="slow">
      <span
        class="typing__slow"
        aria-hidden="true"
      >Ainda pensando…</span>
      <button
        type="button"
        class="typing__stop"
        @click="emit('stop')"
      >
        Parar
      </button>
    </template>
  </span>
</template>

<style scoped>
.typing {
  display: inline-flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  align-items: center;
  min-height: var(--fg-space-6);
}

.typing__status {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
}

.typing__slow {
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.typing__stop {
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font: inherit;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  cursor: pointer;
  background-color: var(--fg-action-soft-bg);
  border: 0;
  border-radius: var(--fg-radius-pill);
}

.typing__stop:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.typing__dot {
  width: var(--fg-space-2);
  height: var(--fg-space-2);
  background-color: var(--fg-text-secondary);
  border-radius: var(--fg-radius-pill);
  animation: typing-pulse var(--fg-skeleton-duration) var(--fg-ease-standard) infinite;
}

.typing__dot:nth-child(2) {
  animation-delay: var(--fg-duration-base);
}

.typing__dot:nth-child(3) {
  animation-delay: calc(var(--fg-duration-base) * 2);
}

@keyframes typing-pulse {
  0%,
  60%,
  100% {
    opacity: 0.35;
    transform: translateY(0);
  }

  30% {
    opacity: 1;
    transform: translateY(calc(var(--fg-space-1) * -1));
  }
}

/* Sem movimento: pontos parados, ainda visíveis */
@media (prefers-reduced-motion: reduce) {
  .typing__dot {
    animation: none;
  }
}
</style>
