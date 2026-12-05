<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** `null` (sem foto cadastrada) mostra o fallback neutro. */
  src: string | null
  /** Obrigatório. Use '' só para imagem decorativa. */
  alt: string
  /** Proporção fixa: a caixa existe antes da imagem chegar (sem layout shift). */
  ratio: '1/1' | '4/3' | '16/9'
  radius?: 'sm' | 'md' | 'lg'
  /** Repassado ao <NuxtImg>, ex.: "100vw sm:50vw". */
  sizes?: string
  /** Imagem acima da dobra: carrega eager e com prioridade alta. */
  priority?: boolean
}>(), {
  radius: 'md',
  sizes: undefined,
})

type Status = 'loading' | 'loaded' | 'error'

const root = ref<HTMLElement | null>(null)
const status = ref<Status>(props.src ? 'loading' : 'error')

watch(() => props.src, (src) => {
  status.value = src ? 'loading' : 'error'
})

// Com SSR a imagem pode terminar de carregar antes da hidratação:
// aí o evento `load` já passou e o skeleton ficaria para sempre.
onMounted(() => {
  const img = root.value?.querySelector('img')
  if (img?.complete) {
    status.value = img.naturalWidth > 0 ? 'loaded' : 'error'
  }
})

const ratioClass = computed(() => `image--${props.ratio.replace('/', '-')}`)
</script>

<template>
  <div
    ref="root"
    class="image"
    :class="[ratioClass, `image--radius-${radius}`]"
    :aria-busy="status === 'loading' || undefined"
  >
    <NuxtImg
      v-if="src && status !== 'error'"
      :src="src"
      :alt="alt"
      :sizes="sizes"
      :loading="priority ? 'eager' : 'lazy'"
      :fetchpriority="priority ? 'high' : undefined"
      class="image__img"
      :class="{ 'image__img--hidden': status === 'loading' }"
      @load="status = 'loaded'"
      @error="status = 'error'"
    />
    <UiSkeleton
      v-if="status === 'loading'"
      class="image__layer"
    />
    <div
      v-if="status === 'error'"
      class="image__layer image__fallback"
      :role="alt ? 'img' : undefined"
      :aria-label="alt || undefined"
      :aria-hidden="alt ? undefined : 'true'"
    >
      <UiIcon name="lucide:image-off" />
    </div>
  </div>
</template>

<style scoped>
.image {
  position: relative;
  width: 100%;
  overflow: hidden;
}

.image--1-1 {
  aspect-ratio: 1 / 1;
}

.image--4-3 {
  aspect-ratio: 4 / 3;
}

.image--16-9 {
  aspect-ratio: 16 / 9;
}

.image--radius-sm {
  border-radius: var(--fg-radius-sm);
}

.image--radius-md {
  border-radius: var(--fg-radius-md);
}

.image--radius-lg {
  border-radius: var(--fg-radius-lg);
}

.image__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: opacity var(--fg-duration-base) var(--fg-ease-standard);
}

.image__img--hidden {
  opacity: 0;
}

.image__layer {
  position: absolute;
  inset: 0;
}

.image__fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--fg-font-size-xl);
  color: var(--fg-text-muted);
  background-color: var(--fg-surface-sunken);
}
</style>
