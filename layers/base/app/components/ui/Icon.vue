<script setup lang="ts">
withDefaults(defineProps<{
  /** Só o set Lucide: `lucide:arrow-right`. */
  name: `lucide:${string}`
  /** Com rótulo, o ícone carrega significado (`role="img"`). Sem, é decorativo. */
  label?: string
}>(), {
  label: undefined,
})
</script>

<template>
  <Icon
    :name="name"
    class="icon"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  />
</template>

<style scoped>
.icon {
  flex-shrink: 0;
  width: 1em;
  height: 1em;
}
</style>
