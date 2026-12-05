<script setup lang="ts">
// Layout próprio do painel: sem o fundo da conversa, sem menu do cliente. Não é indexável.
useSeoMeta({ robots: 'noindex, nofollow' })
</script>

<template>
  <div class="admin">
    <header class="admin__header">
      <NuxtLink
        to="/admin"
        class="admin__brand"
      >
        Fulgoor · Painel
      </NuxtLink>
      <nav aria-label="Painel">
        <ul class="admin__nav">
          <li>
            <NuxtLink
              to="/admin"
              class="admin__link"
            >
              Perfumes
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </header>
    <main class="admin__main">
      <slot />
    </main>
  </div>
</template>

<style scoped>
.admin {
  min-height: 100dvh;
  background-color: var(--fg-surface-raised);
}

.admin__header {
  display: flex;
  gap: var(--fg-space-4);
  align-items: center;
  justify-content: space-between;
  min-height: var(--fg-header-height);
  padding-inline: var(--fg-gutter-start) var(--fg-gutter-end);
  border-block-end: var(--fg-border-width-thin) solid var(--fg-border-strong);
}

.admin__brand {
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  text-decoration: none;
}

.admin__nav {
  display: flex;
  gap: var(--fg-space-2);
  padding: 0;
  margin: 0;
  list-style: none;
}

.admin__link {
  display: inline-flex;
  align-items: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  color: var(--fg-text-primary);
  text-decoration: none;
  border-radius: var(--fg-radius-lg);
}

.admin__link:focus-visible,
.admin__brand:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.admin__main {
  width: 100%;
  max-width: var(--fg-width-admin);
  padding: var(--fg-space-6) var(--fg-gutter-end) var(--fg-space-12) var(--fg-gutter-start);
  margin-inline: auto;
}
</style>
