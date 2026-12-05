<script setup lang="ts">
import type { MessagePart } from '#conversation/types/message'

defineProps<{ part: Extract<MessagePart, { type: 'text' }> }>()
</script>

<template>
  <p
    v-if="part.text"
    class="text"
  >
    {{ part.text }}
  </p>
</template>

<style scoped>
.text {
  margin: 0;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
}
</style>
