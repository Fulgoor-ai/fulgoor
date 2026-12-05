<script setup lang="ts">
import type { AdminProduct, ProductStatus } from '#catalog/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Perfumes — Painel Fulgoor' })

const { data, error, status, refresh } = useFetch<{ items: AdminProduct[] }>('/api/admin/products', {
  key: 'admin:products',
})

const statusFilter = ref<'all' | ProductStatus>('all')
const search = ref('')

const statusOptions = [
  { value: 'all', label: 'Todos os status' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'published', label: 'Publicado' },
  { value: 'inactive', label: 'Inativo' },
]

const norm = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

const items = computed(() => {
  const q = norm(search.value.trim())
  return (data.value?.items ?? []).filter(p =>
    (statusFilter.value === 'all' || p.status === statusFilter.value)
    && (!q || norm(`${p.name} ${p.brand}`).includes(q)),
  )
})
</script>

<template>
  <div class="list">
    <div class="list__head">
      <h1 class="list__title">
        Perfumes
      </h1>
      <UiButton to="/admin/perfumes/novo">
        Novo perfume
      </UiButton>
    </div>

    <div class="list__filters">
      <UiField
        v-slot="f"
        label="Buscar por nome ou marca"
      >
        <UiInput
          :id="f.id"
          v-model="search"
          type="search"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Status"
      >
        <UiSelect
          :id="f.id"
          v-model="statusFilter"
          :options="statusOptions"
        />
      </UiField>
    </div>

    <p
      v-if="error"
      class="list__state"
      role="alert"
    >
      Não conseguimos carregar os perfumes.
      <UiButton
        variant="soft"
        size="sm"
        @click="refresh()"
      >
        Tentar de novo
      </UiButton>
    </p>
    <p
      v-else-if="status === 'pending' && !data"
      class="list__state"
      role="status"
    >
      Carregando…
    </p>
    <p
      v-else-if="!items.length"
      class="list__state"
    >
      Nenhum perfume encontrado.
    </p>

    <ul
      v-else
      class="list__items"
    >
      <li
        v-for="p in items"
        :key="p.id"
        class="item"
      >
        <div class="item__main">
          <h2 class="item__name">
            <NuxtLink
              :to="`/admin/perfumes/${p.id}`"
              class="item__link"
            >
              {{ p.name }}<template v-if="p.version">
                , {{ p.version }}
              </template>
            </NuxtLink>
          </h2>
          <p class="item__brand">
            {{ p.brand }}
          </p>
          <CatalogAdminStatus :status="p.status" />
        </div>
        <ul
          class="item__presentations"
          aria-label="Apresentações"
        >
          <li
            v-for="pr in p.presentations"
            :key="pr.id"
            class="item__presentation"
          >
            <span class="item__kind">{{ pr.kind === 'decant' ? 'Decant' : 'Frasco' }} {{ pr.volumeMl }} ml</span>
            <CatalogAvailability :availability="pr.availability" />
          </li>
        </ul>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.list {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
}

.list__head {
  display: flex;
  gap: var(--fg-space-3);
  align-items: center;
  justify-content: space-between;
}

.list__title {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
}

.list__filters {
  display: grid;
  gap: var(--fg-space-3);
}

.list__state {
  display: flex;
  gap: var(--fg-space-3);
  align-items: center;
  margin: 0;
  color: var(--fg-text-secondary);
}

.list__items {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: 0;
  margin: 0;
  list-style: none;
}

.item {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-4);
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-lg);
}

.item__main {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  align-items: flex-start;
}

.item__name,
.item__brand {
  margin: 0;
}

.item__name {
  font-size: var(--fg-font-size-lg);
}

.item__brand {
  color: var(--fg-text-secondary);
}

.item__link {
  min-height: var(--fg-tap-target);
  color: var(--fg-text-primary);
}

.item__link:focus-visible {
  outline: none;
  box-shadow: var(--fg-focus-ring);
}

.item__presentations {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  padding: 0;
  margin: 0;
  list-style: none;
}

.item__presentation {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  align-items: baseline;
}

.item__kind {
  font-weight: var(--fg-font-weight-medium);
}

@media (width >= 1024px) {
  .list__filters {
    grid-template-columns: 2fr 1fr;
  }

  .item {
    flex-direction: row;
    justify-content: space-between;
  }
}
</style>
