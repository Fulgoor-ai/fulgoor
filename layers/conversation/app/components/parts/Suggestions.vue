<script setup lang="ts">
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'suggestions' }> }>()

// TODO: MIR-72 preenche este arquivo. Até lá a parte não renderiza nada.
if (import.meta.dev) console.warn('[conversa] parte "suggestions" ainda é stub (MIR-72)')
</script>

<template>
  <!-- TODO: MIR-72: sem saída visual por enquanto -->
  <span v-if="false" />
</template>
