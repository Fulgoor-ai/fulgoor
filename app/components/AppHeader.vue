<script setup lang="ts">
import { headerLinks } from '../utils/navigation'

withDefaults(defineProps<{
  /** `back`: seta no lugar do menu (detalhe do perfume). */
  variant?: 'default' | 'back'
  /** Itens do kit. Chega por prop: o header não lê o kit. 0 esconde o carrinho. */
  cartCount?: number
}>(), {
  variant: 'default',
  cartCount: 0,
})

const emit = defineEmits<{
  menu: []
  back: []
}>()
</script>

<template>
  <header
    class="header"
    :class="`header--${variant}`"
  >
    <div class="header__start">
      <UiIconButton
        v-if="variant === 'back'"
        label="Voltar"
        icon="lucide:arrow-left"
        @click="emit('back')"
      />
      <UiIconButton
        v-else
        class="header__menu"
        label="Abrir menu"
        icon="lucide:menu"
        @click="emit('menu')"
      />
    </div>

    <AppLogo class="header__logo" />

    <nav
      class="header__links"
      aria-label="Principal"
    >
      <NuxtLink
        v-for="link in headerLinks"
        :key="link.to"
        :to="link.to"
        class="header__link"
      >
        {{ link.label }}
      </NuxtLink>
    </nav>

    <!-- O espaço do carrinho existe sempre: nada muda de lugar quando ele aparece. -->
    <div class="header__cart">
      <UiIconButton
        v-if="cartCount > 0"
        label="Carrinho"
        icon="lucide:shopping-bag"
        variant="soft"
        to="/kit"
        :badge="cartCount"
      />
    </div>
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
  background-color: var(--fg-header-bg);
  border-bottom: var(--fg-border-width-thin) solid var(--fg-border-subtle);
  backdrop-filter: blur(var(--fg-blur-glass));
}

.header__start,
.header__cart {
  display: grid;
  place-items: center;
  width: var(--fg-tap-target);
  height: var(--fg-tap-target);
}

.header__logo {
  justify-self: center;
}

.header__links {
  display: none;
}

@media (width >= 1024px) {
  .header {
    grid-template-columns: auto 1fr auto;
    column-gap: var(--fg-space-6);
    padding-inline: var(--fg-gutter);
  }

  /* Logo à esquerda, links à direita. O hambúrguer só existe abaixo de 1024 px. */
  .header--default .header__start {
    display: none;
  }

  .header--default {
    grid-template-columns: 1fr auto var(--fg-tap-target);
  }

  .header--default .header__logo {
    grid-row: 1;
    grid-column: 1;
    justify-self: start;
  }

  .header__links {
    display: flex;
    gap: var(--fg-space-6);
    align-items: center;
  }

  .header--default .header__links {
    grid-row: 1;
    grid-column: 2;
  }

  .header--default .header__cart {
    grid-row: 1;
    grid-column: 3;
  }

  .header--back .header__logo {
    justify-self: start;
  }

  .header__link {
    display: inline-flex;
    align-items: center;
    min-height: var(--fg-tap-target);
    font-size: var(--fg-font-size-sm);
    font-weight: var(--fg-font-weight-medium);
    color: var(--fg-text-primary);
    text-decoration: none;
  }

  .header__link:focus-visible {
    border-radius: var(--fg-radius-sm);
    outline: none;
    box-shadow: var(--fg-focus-ring);
  }
}

@media (width >= 1024px) and (hover: hover) {
  .header__link:hover {
    text-decoration: underline;
  }
}
</style>
