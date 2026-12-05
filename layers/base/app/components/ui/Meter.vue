<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** Intensidade de 0 a 1. Valores fora do intervalo são limitados. */
  value: number
  label: string
  /** Esconde o rótulo visualmente (continua acessível). */
  hideLabel?: boolean
  /** Texto lido pelo leitor de tela no lugar da porcentagem, ex.: "média". */
  valueText?: string
}>(), {
  valueText: undefined,
})

const id = useId()

const clamped = computed(() => {
  if (import.meta.dev && (props.value < 0 || props.value > 1)) {
    console.warn(`[UiMeter] value deve estar entre 0 e 1, recebeu ${props.value}`)
  }
  return Math.min(1, Math.max(0, Number.isFinite(props.value) ? props.value : 0))
})

const percent = computed(() => Math.round(clamped.value * 100))
</script>

<template>
  <div class="meter">
    <span
      :id="id"
      class="meter__label"
      :class="{ 'visually-hidden': hideLabel }"
    >{{ label }}</span>
    <div
      class="meter__track"
      role="meter"
      :aria-labelledby="id"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="percent"
      :aria-valuetext="valueText ?? `${percent}%`"
    >
      <div
        class="meter__fill"
        :style="{ width: `${percent}%` }"
      />
    </div>
  </div>
</template>

<style scoped>
.meter {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  width: 100%;
}

.meter__label {
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.meter__track {
  height: var(--fg-space-2);
  overflow: hidden;
  background-color: var(--fg-meter-track);
  border-radius: var(--fg-radius-pill);
}

.meter__fill {
  height: 100%;
  background-color: var(--fg-meter-fill);
  border-radius: inherit;
  transition: width var(--fg-duration-slow) var(--fg-ease-standard);
}
</style>
