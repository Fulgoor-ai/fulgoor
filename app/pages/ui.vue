<script setup lang="ts">
// Vitrine dos primitivos Ui* para revisão visual no QA.
// TODO: esconder/remover antes do lançamento público (hoje só tem noindex).
useSeoMeta({ title: 'Fulgoor — primitivos de UI', robots: 'noindex, nofollow' })

const moods = ['Fresco e marcante', 'Perfumes árabes', 'Para usar à noite', 'Doce e aveludado']
const selectedMoods = ref<string[]>(['Perfumes árabes'])
const toggle = (mood: string) => {
  selectedMoods.value = selectedMoods.value.includes(mood)
    ? selectedMoods.value.filter(m => m !== mood)
    : [...selectedMoods.value, mood]
}

const sending = ref(false)
const send = () => {
  sending.value = true
  setTimeout(() => (sending.value = false), 1500)
}
</script>

<template>
  <div class="showcase">
    <h1 class="showcase__title">
      Primitivos de UI
    </h1>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiButton
      </h2>
      <UiButton block>
        Adicionar decante
      </UiButton>
      <div class="showcase__row">
        <UiButton
          variant="soft"
          size="sm"
        >
          Comparar fragrâncias
        </UiButton>
        <UiButton
          variant="ghost"
          size="sm"
        >
          Cancelar
        </UiButton>
      </div>
      <div class="showcase__row">
        <UiButton
          variant="soft"
          :loading="sending"
          @click="send"
        >
          Enviar (clique)
          <template #trailing>
            <Icon name="lucide:arrow-right" />
          </template>
        </UiButton>
        <UiButton disabled>
          Desabilitado
        </UiButton>
      </div>
      <UiButton
        to="/"
        variant="ghost"
      >
        <template #leading>
          <Icon name="lucide:arrow-left" />
        </template>
        Voltar para a home (link)
      </UiButton>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiChip — resposta rápida
      </h2>
      <div
        class="showcase__chips"
        role="group"
        aria-label="Sugestões de resposta"
      >
        <UiChip
          v-for="mood in moods"
          :key="mood"
        >
          {{ mood }}
        </UiChip>
      </div>

      <h2 class="showcase__label">
        UiChip — filtro (toggle)
      </h2>
      <div
        class="showcase__chips"
        role="group"
        aria-label="Filtros"
      >
        <UiChip
          v-for="mood in moods"
          :key="mood"
          :selected="selectedMoods.includes(mood)"
          @click="toggle(mood)"
        >
          {{ mood }}
        </UiChip>
      </div>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiCard
      </h2>
      <UiCard>
        <p>Vidro — bolha da IA e cards dentro da conversa.</p>
      </UiCard>
      <UiCard surface="raised">
        <p>Raised — decisão (card de recomendação, composer).</p>
      </UiCard>
      <UiCard surface="sunken">
        <p>Sunken — vazio / placeholder.</p>
      </UiCard>
      <UiCard
        interactive
        as="article"
      >
        <NuxtLink
          to="/"
          class="stretched-link showcase__card-link"
        >
          Card interativo
        </NuxtLink>
        <p>O card inteiro é clicável; navegue com Tab para ver o foco.</p>
      </UiCard>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiMeter
      </h2>
      <UiMeter
        label="Doçura"
        :value="0.5"
      />
      <UiMeter
        label="Frescor"
        :value="0.8"
      />
      <UiMeter
        label="Intensidade"
        :value="0.25"
        value-text="baixa"
      />
    </section>
  </div>
</template>

<style scoped>
.showcase {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-8);
  padding-block: var(--fg-space-6) var(--fg-space-16);
}

.showcase__title {
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
}

.showcase__section {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
}

.showcase__label {
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  letter-spacing: var(--fg-letter-spacing-caps);
  text-transform: uppercase;
}

.showcase__row,
.showcase__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}

.showcase__card-link {
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  text-decoration: none;
}
</style>
