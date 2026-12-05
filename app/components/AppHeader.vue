<template>
  <header class="header">
    <!-- TODO: trocar por UiIconButton quando o primitivo existir; menu ainda não abre nada. -->
    <button
      type="button"
      class="header__action"
      aria-label="Abrir menu"
    >
      <Icon
        name="lucide:menu"
        aria-hidden="true"
      />
    </button>

    <NuxtLink
      to="/"
      class="header__logo"
    >
      Fulgoor
    </NuxtLink>

    <span
      class="header__action"
      aria-hidden="true"
    />
  </header>
</template>

<style scoped>
.header {
  position: sticky;
  top: 0;
  z-index: var(--fg-z-sticky);
  display: grid;
  grid-template-columns: var(--fg-tap-target) 1fr var(--fg-tap-target);
  align-items: center;
  height: var(--fg-header-height);
  padding-inline: var(--fg-space-2);
}

.header__action {
  display: grid;
  place-items: center;
  width: var(--fg-tap-target);
  height: var(--fg-tap-target);
  font-size: var(--fg-font-size-xl);
  color: var(--fg-text-primary);
  background: none;
  border: 0;
  border-radius: var(--fg-radius-pill);
}

.header__logo {
  justify-self: center;
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-extrabold);
  color: var(--fg-text-primary);
  text-decoration: none;
}
</style>
