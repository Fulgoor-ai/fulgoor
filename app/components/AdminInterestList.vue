<script setup lang="ts">
import type { InterestSignup } from '#catalog/types/admin'

/** Inscritos na lista de interesse de uma apresentação. Contato mascarado até o operador pedir. */
const props = defineProps<{
  items: readonly InterestSignup[]
  /** Nome do arquivo exportado, sem extensão. */
  filename: string
}>()

const revealed = ref(false)
const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')

function exportCsv() {
  const blob = new Blob([interestCsv(props.items)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <section class="interest">
    <h3 class="interest__title">
      Lista de interesse: {{ items.length }} {{ items.length === 1 ? 'inscrito' : 'inscritos' }}
    </h3>
    <p
      v-if="!items.length"
      class="interest__empty"
    >
      Ninguém se inscreveu ainda.
    </p>
    <template v-else>
      <div class="interest__actions">
        <UiButton
          variant="soft"
          size="sm"
          :aria-pressed="revealed"
          @click="revealed = !revealed"
        >
          {{ revealed ? 'Ocultar contatos' : 'Mostrar contatos' }}
        </UiButton>
        <UiButton
          variant="soft"
          size="sm"
          @click="exportCsv"
        >
          Exportar CSV
        </UiButton>
      </div>
      <ul class="interest__list">
        <li
          v-for="item in items"
          :key="item.id"
          class="interest__item"
        >
          <span class="interest__contact">{{ revealed ? item.contact : maskContact(item.contact) }}</span>
          <span class="interest__date">{{ date(item.createdAt) }}</span>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.interest {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
}

.interest__title {
  margin: 0;
  font-size: var(--fg-font-size-md);
}

.interest__empty {
  margin: 0;
}

.interest__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}

.interest__list {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  padding: 0;
  margin: 0;
  list-style: none;
}

.interest__item {
  display: flex;
  gap: var(--fg-space-3);
  justify-content: space-between;
}

.interest__date {
  color: var(--fg-text-secondary);
}
</style>
