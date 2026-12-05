<script setup lang="ts">
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'product-comparison' }> }>()

// TODO: MIR-72 preenche este arquivo. Até lá a parte não renderiza nada.
if (import.meta.dev) console.warn('[conversa] parte "product-comparison" ainda é stub (MIR-72)')
</script>

<template>
  <!-- TODO: MIR-72: sem saída visual por enquanto -->
  <span v-if="false" />
</template>
