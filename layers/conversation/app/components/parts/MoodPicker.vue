<script setup lang="ts">
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'mood-picker' }> }>()

// TODO: MIR-73 preenche este arquivo. Até lá a parte não renderiza nada.
if (import.meta.dev) console.warn('[conversa] parte "mood-picker" ainda é stub (MIR-73)')
</script>

<template>
  <!-- TODO: MIR-73: sem saída visual por enquanto -->
  <span v-if="false" />
</template>
