<script setup lang="ts">
// Textos provisórios do piloto: confirmar com o Lucas junto das decisões da MIR-80.
const steps = [
  { title: 'Conte como quer se sentir', text: 'Descreva a ocasião ou escolha uma sensação. A gente entende o que combina com você.' },
  { title: 'Monte seu kit de decants', text: 'Recomendamos quatro perfumes árabes para você testar em casa, em frascos pequenos.' },
  { title: 'Teste e ganhe crédito', text: 'Gostou de um? O valor do kit vira crédito para levar o frasco inteiro.' },
]
</script>

<template>
  <section
    id="como-funciona"
    class="how"
    aria-labelledby="como-funciona-titulo"
  >
    <h2
      id="como-funciona-titulo"
      class="how__title"
    >
      Como funciona
    </h2>
    <ol class="how__list">
      <li
        v-for="(step, index) in steps"
        :key="step.title"
        class="how__step"
      >
        <span
          class="how__number"
          aria-hidden="true"
        >{{ index + 1 }}</span>
        <h3 class="how__step-title">
          {{ step.title }}
        </h3>
        <p class="how__text">
          {{ step.text }}
        </p>
      </li>
    </ol>
  </section>
</template>

<style scoped>
.how {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-6);
  padding-block: var(--fg-space-12);
  scroll-margin-top: var(--fg-header-height);
}

.how__title {
  margin: 0;
  font-size: var(--fg-font-size-xl);
  font-weight: var(--fg-font-weight-semibold);
}

.how__list {
  display: grid;
  gap: var(--fg-space-6);
  padding: 0;
  margin: 0;
  list-style: none;
}

.how__step {
  display: grid;
  gap: var(--fg-space-1);
}

.how__number {
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-extrabold);
  line-height: var(--fg-line-height-tight);
  color: var(--fg-text-decorative);
}

.how__step-title {
  margin: 0;
  font-size: var(--fg-font-size-md);
  font-weight: var(--fg-font-weight-semibold);
}

.how__text {
  margin: 0;
  color: var(--fg-text-secondary);
  line-height: var(--fg-line-height-normal);
}

@media (width >= 1024px) {
  .how__list {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
