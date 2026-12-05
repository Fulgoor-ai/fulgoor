<script setup lang="ts">
// Texto até o SVG da MIR-59 chegar. Troca num lugar só: este arquivo.
</script>

<template>
  <NuxtLink
    to="/"
    class="logo"
    aria-label="Fulgoor, página inicial"
  >
    Fulgoor
  </NuxtLink>
</template>

<style scoped>
.logo {
  display: inline-flex;
  align-items: center;
  min-height: var(--fg-tap-target);
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-extrabold);
  color: var(--fg-text-primary);
  text-decoration: none;
}

.logo:focus-visible {
  border-radius: var(--fg-radius-sm);
  outline: none;
  box-shadow: var(--fg-focus-ring);
}
</style>
