<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** Valor em centavos inteiros (20000 = R$ 200,00). */
  cents: number
  size?: 'md' | 'lg'
}>(), {
  size: 'md',
})

// Centavos fracionados indicam bug no contrato. Não renderizamos um preço
// errado nem derrubamos a página: o valor some e o erro aparece no console.
const formatted = computed(() => {
  if (!Number.isInteger(props.cents)) {
    console.error(`[UiPrice] cents deve ser inteiro, recebeu ${props.cents}`)
    return null
  }
  return formatCurrency(props.cents)
})
</script>

<template>
  <data
    v-if="formatted"
    class="price"
    :class="`price--${size}`"
    :value="cents"
  >{{ formatted }}</data>
</template>

<style scoped>
.price {
  font-weight: var(--fg-font-weight-semibold);
  font-variant-numeric: tabular-nums;
  line-height: var(--fg-line-height-tight);
  color: var(--fg-text-primary);
  white-space: nowrap;
}

.price--md {
  font-size: var(--fg-font-size-md);
}

.price--lg {
  font-size: var(--fg-font-size-xl);
}
</style>
