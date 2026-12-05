<template>
  <span
    class="typing"
    role="status"
  >
    <span class="visually-hidden">Fulgoor está respondendo…</span>
    <span
      v-for="n in 3"
      :key="n"
      class="typing__dot"
      aria-hidden="true"
    />
  </span>
</template>

<style scoped>
.typing {
  display: inline-flex;
  gap: var(--fg-space-1);
  align-items: center;
  min-height: var(--fg-space-6);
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
