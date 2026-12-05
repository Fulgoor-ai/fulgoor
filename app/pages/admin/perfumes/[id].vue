<script setup lang="ts">
import type { AdminProduct } from '#catalog/types/admin'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const id = computed(() => String(route.params.id))

// Sem cache compartilhado: o formulário parte sempre do que o servidor tem agora.
const { data: product, error, refresh } = await useFetch<AdminProduct>(
  () => `/api/admin/products/${encodeURIComponent(id.value)}`,
  { key: `admin:product:${id.value}`, getCachedData: () => undefined },
)

useSeoMeta({ title: () => product.value ? `${product.value.name} — Painel Fulgoor` : 'Perfume — Painel Fulgoor' })
const notFound = computed(() => error.value?.statusCode === 404)
</script>

<template>
  <section
    v-if="notFound"
    class="state"
  >
    <h1>Perfume não encontrado</h1>
    <UiButton to="/admin">
      Voltar à lista
    </UiButton>
  </section>
  <section
    v-else-if="error"
    class="state"
    role="alert"
  >
    <h1>Não conseguimos carregar o perfume</h1>
    <UiButton @click="refresh()">
      Tentar de novo
    </UiButton>
  </section>
  <AdminProductEditor
    v-else-if="product"
    :key="product.id"
    :initial="product"
  />
</template>

<style scoped>
.state {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  align-items: flex-start;
}
</style>
