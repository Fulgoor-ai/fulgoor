<script setup lang="ts">
const route = useRoute()
const router = useRouter()

const menuOpen = ref(false)

// Páginas pedem a seta no lugar do menu com definePageMeta({ header: 'back' }).
const variant = computed(() => route.meta.header === 'back' ? 'back' : 'default')

// Fecha o menu ao trocar de rota (o link já fecha, isto cobre voltar/avançar).
watch(() => route.fullPath, () => {
  menuOpen.value = false
})

function goBack() {
  if (window.history.state?.back) router.back()
  else router.push('/')
}
</script>

<template>
  <div class="layout">
    <!-- A contagem do carrinho é ligada à store do kit na MIR-70. -->
    <AppHeader
      :variant="variant"
      :cart-count="0"
      @menu="menuOpen = true"
      @back="goBack"
    />
    <AppMenu v-model:open="menuOpen" />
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
  max-width: var(--fg-width-page);
  margin-inline: auto;
  padding-inline: var(--fg-gutter-start) var(--fg-gutter-end);
  padding-bottom: var(--fg-safe-bottom);
}
</style>
