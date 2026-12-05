<script setup lang="ts">
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'suggestions' }> }>()

// As sugestões do último turno vivem acima do composer (`ConversationSuggestions`,
// posicionado pela página), nunca dentro da thread. Esta parte só existe para o
// registro conhecer o tipo e não renderiza nada.
</script>

<template>
  <span v-if="false" />
</template>
