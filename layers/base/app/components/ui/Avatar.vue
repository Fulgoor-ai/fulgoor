<script setup lang="ts">
withDefaults(defineProps<{
  /** assistant = orbe em gradiente que representa a IA. */
  variant?: 'assistant'
  size?: 'sm' | 'md'
  /** Com rótulo, o avatar é anunciado. Sem, é decorativo (o texto ao lado já diz quem fala). */
  label?: string
}>(), {
  variant: 'assistant',
  size: 'md',
  label: undefined,
})
</script>

<template>
  <span
    class="avatar"
    :class="[`avatar--${variant}`, `avatar--${size}`]"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  />
</template>

<style scoped>
.avatar {
  display: inline-block;
  flex-shrink: 0;
  border-radius: var(--fg-radius-pill);
}

.avatar--assistant {
  background: var(--fg-avatar-assistant);
}

.avatar--sm {
  width: var(--fg-avatar-size-sm);
  height: var(--fg-avatar-size-sm);
}

.avatar--md {
  width: var(--fg-avatar-size-md);
  height: var(--fg-avatar-size-md);
}
</style>
