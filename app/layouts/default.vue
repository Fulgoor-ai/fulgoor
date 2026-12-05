<template>
  <div class="layout">
    <AppHeader />
    <main class="layout__main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}

.layout__main {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  max-width: var(--fg-content-max);
  margin-inline: auto;
  padding-inline: var(--fg-gutter);
  padding-bottom: var(--fg-safe-bottom);
}
</style>
