<script setup lang="ts">
useSeoMeta({ title: 'Fulgoor — seu próximo perfume ainda é uma descoberta' })
</script>

<template>
  <section class="hero">
    <h1 class="hero__title">
      Seu próximo perfume ainda é uma <em>descoberta</em>
    </h1>
    <p class="hero__subtitle">
      Uma forma fácil e confiável de achar a sua fragrância árabe mais marcante.
    </p>
  </section>
</template>

<style scoped>
.hero {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  padding-block: var(--fg-space-8);
}

.hero__title {
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
  line-height: var(--fg-line-height-tight);
}

.hero__title em {
  font-weight: var(--fg-font-weight-extrabold);
}

.hero__subtitle {
  color: var(--fg-text-secondary);
}
</style>
