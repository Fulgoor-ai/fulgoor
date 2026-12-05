<script setup lang="ts">
import { menuItems } from '../utils/navigation'

/** Aberto ou fechado. O pai abre; o menu fecha com Esc, toque fora, link ou botão. */
const open = defineModel<boolean>('open', { default: false })

const panel = ref<HTMLElement>()
const closeButton = ref<{ $el: HTMLElement } | null>(null)
let opener: HTMLElement | null = null

const focusableSelector = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

function close() {
  open.value = false
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    return close()
  }
  if (event.key !== 'Tab' || !panel.value) return

  // Foco preso: Tab no último volta ao primeiro e Shift+Tab no primeiro vai ao último.
  const items = [...panel.value.querySelectorAll<HTMLElement>(focusableSelector)]
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return
  const active = document.activeElement
  if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  }
  else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(open, async (isOpen) => {
  if (typeof document === 'undefined') return
  if (isOpen) {
    opener = document.activeElement as HTMLElement | null
    document.body.style.overflow = 'hidden' // o fundo não rola
    await nextTick()
    closeButton.value?.$el.focus()
  }
  else {
    document.body.style.overflow = ''
    opener?.focus() // o foco volta ao botão de menu
    opener = null
  }
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') document.body.style.overflow = ''
})
</script>

<template>
  <Transition name="menu">
    <div
      v-if="open"
      class="menu"
      @keydown="onKeydown"
    >
      <!-- Toque fora fecha. Quem usa teclado fecha com Esc. -->
      <div
        class="menu__backdrop"
        aria-hidden="true"
        data-testid="menu-backdrop"
        @click="close"
      />

      <div
        ref="panel"
        class="menu__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
      >
        <div class="menu__head">
          <AppLogo />
          <UiIconButton
            ref="closeButton"
            label="Fechar menu"
            icon="lucide:x"
            @click="close"
          />
        </div>

        <nav aria-label="Menu principal">
          <ul class="menu__list">
            <li
              v-for="item in menuItems"
              :key="item.to"
            >
              <NuxtLink
                :to="item.to"
                class="menu__link"
                @click="close"
              >
                <UiIcon :name="item.icon" />
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <div class="menu__safe" />
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.menu {
  position: fixed;
  inset: 0;
  z-index: var(--fg-z-drawer);
}

.menu__backdrop {
  position: absolute;
  inset: 0;
  background-color: var(--fg-surface-inverse);
  opacity: 0.4;
}

.menu__panel {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
  width: min(20rem, 85vw);
  padding: var(--fg-space-2) var(--fg-space-4) var(--fg-space-4);
  overflow-y: auto;
  background-color: var(--fg-surface-raised);
  box-shadow: var(--fg-shadow-md);
}

.menu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--fg-header-height);
}

.menu__safe {
  flex: none;
  height: var(--fg-safe-bottom);
}

.menu__list {
  display: grid;
  gap: var(--fg-space-1);
  padding: 0;
  list-style: none;
}

.menu__link {
  display: flex;
  gap: var(--fg-space-3);
  align-items: center;
  min-height: var(--fg-tap-target);
  padding-inline: var(--fg-space-3);
  font-size: var(--fg-font-size-md);
  font-weight: var(--fg-font-weight-medium);
  color: var(--fg-text-primary);
  text-decoration: none;
  border-radius: var(--fg-radius-lg);
}

.menu__link:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

@media (hover: hover) {
  .menu__link:hover {
    background-color: var(--fg-surface-accent);
  }
}

/* Só opacity e transform. Com reduced-motion as durações já são zero. */
.menu-enter-active,
.menu-leave-active {
  transition: opacity var(--fg-duration-base) var(--fg-ease-standard);
}

.menu-enter-active .menu__panel,
.menu-leave-active .menu__panel {
  transition: transform var(--fg-duration-base) var(--fg-ease-enter);
}

.menu-enter-from,
.menu-leave-to {
  opacity: 0;
}

.menu-enter-from .menu__panel,
.menu-leave-to .menu__panel {
  transform: translateX(-100%);
}

/* O menu lateral só existe abaixo de 1024 px. */
@media (width >= 1024px) {
  .menu {
    display: none;
  }
}
</style>
