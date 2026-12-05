<script setup lang="ts">
import type { SupplierOfferInput } from '#catalog/types/admin'

/**
 * Nova oferta de encomenda. O prazo é o total (fornecedor + envase + transporte) que o
 * contrato recebe; a soma não é feita aqui. Só converte o que foi digitado.
 */
defineProps<{
  errors: Record<string, string>
  busy?: boolean
}>()

const emit = defineEmits<{ submit: [offer: SupplierOfferInput] }>()

const today = () => new Date().toISOString().slice(0, 10)
const form = reactive({ supplier: '', cost: '', price: '', min: '', max: '', confirmed: today(), validUntil: '' })

const num = (t: string) => (t.trim() === '' ? Number.NaN : Number(t))
const day = (t: string) => new Date(`${t}T00:00:00`).toISOString()

function submit() {
  emit('submit', {
    supplier: form.supplier.trim(),
    costCents: parseBRL(form.cost) as number,
    priceCents: parseBRL(form.price) as number,
    leadTimeDays: { min: num(form.min), max: num(form.max) },
    confirmedAt: day(form.confirmed),
    validUntil: form.validUntil ? day(form.validUntil) : (undefined as unknown as string),
  })
}

/** Renovar: reabre o formulário com os dados da oferta anterior. */
defineExpose({
  fill(offer: Partial<typeof form>) {
    Object.assign(form, offer)
  },
})
</script>

<template>
  <form
    class="offer"
    novalidate
    aria-label="Nova oferta de encomenda"
    @submit.prevent="submit"
  >
    <UiField
      v-slot="f"
      label="Fornecedor"
      :error="errors.supplier"
    >
      <UiInput
        :id="f.id"
        v-model="form.supplier"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
        autocomplete="off"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Custo (R$)"
      :error="errors.costCents"
    >
      <UiInput
        :id="f.id"
        v-model="form.cost"
        inputmode="decimal"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
        autocomplete="off"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Preço de venda (R$)"
      :error="errors.priceCents"
    >
      <UiInput
        :id="f.id"
        v-model="form.price"
        inputmode="decimal"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
        autocomplete="off"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Prazo total mínimo (dias)"
      hint="Fornecedor + envase + transporte."
      :error="errors['leadTimeDays.min']"
    >
      <UiInput
        :id="f.id"
        v-model="form.min"
        inputmode="numeric"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
        autocomplete="off"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Prazo total máximo (dias)"
      :error="errors['leadTimeDays.max']"
    >
      <UiInput
        :id="f.id"
        v-model="form.max"
        inputmode="numeric"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
        autocomplete="off"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Data da confirmação"
      :error="errors.confirmedAt"
    >
      <UiInput
        :id="f.id"
        v-model="form.confirmed"
        type="date"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
      />
    </UiField>
    <UiField
      v-slot="f"
      label="Válida até"
      :error="errors.validUntil"
    >
      <UiInput
        :id="f.id"
        v-model="form.validUntil"
        type="date"
        :invalid="f.invalid"
        :aria-describedby="f.describedby"
      />
    </UiField>
    <p
      v-if="errors.form"
      class="offer__error"
      role="alert"
    >
      {{ errors.form }}
    </p>
    <UiButton
      type="submit"
      :loading="busy"
    >
      Salvar oferta
    </UiButton>
  </form>
</template>

<style scoped>
.offer {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-3);
  background-color: var(--fg-surface-raised);
  border-radius: var(--fg-radius-lg);
}

.offer__error {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-danger);
}
</style>
