<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <UiToastHost />
</template>

<style>
/* Transição entre páginas: só opacidade. A duração vira 0 com prefers-reduced-motion (tokens). */
.fade-enter-active,
.fade-leave-active {
  transition: opacity var(--fg-duration-base) var(--fg-ease-standard);
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
