<script setup lang="ts">
withDefaults(defineProps<{
  /**
   * rect = bloco (imagem, card) · text = uma linha de texto · circle = avatar.
   * O tamanho vem do pai: rect e circle preenchem a largura do contêiner.
   */
  shape?: 'rect' | 'text' | 'circle'
}>(), {
  shape: 'rect',
})
</script>

<template>
  <!-- Decorativo: quem carrega anuncia o estado (aria-busy no contêiner). -->
  <span
    class="skeleton"
    :class="`skeleton--${shape}`"
    aria-hidden="true"
  />
</template>

<style scoped>
.skeleton {
  display: block;
  width: 100%;
  background-color: var(--fg-skeleton-base);
  background-image: var(--fg-skeleton-shimmer);
  background-repeat: no-repeat;
  background-size: 50% 100%;

  /* Duração vem dos tokens: em prefers-reduced-motion ela vai a 0 e o brilho para. */
  animation: skeleton-shimmer var(--fg-skeleton-duration) var(--fg-ease-standard) infinite;
}

.skeleton--rect {
  height: 100%;
  border-radius: inherit;
}

.skeleton--text {
  height: 1em;
  border-radius: var(--fg-radius-xs);
}

.skeleton--circle {
  aspect-ratio: 1;
  border-radius: var(--fg-radius-pill);
}

@media (prefers-reduced-motion: reduce) {
  .skeleton {
    animation: none;
  }
}

@keyframes skeleton-shimmer {
  from {
    background-position: -100% 0;
  }

  to {
    background-position: 200% 0;
  }
}
</style>
