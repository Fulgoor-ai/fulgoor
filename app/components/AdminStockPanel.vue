<script setup lang="ts">
/**
 * Estoque de uma apresentação: saldo e disponibilidade da API, receber lote, ajustar e histórico.
 * Não calcula saldo.
 */
const props = defineProps<{
  productId: string
  presentationId: string
  /** Ex.: "Decant 5 ml". */
  label: string
}>()

const { stock, history, interest, loadError, refresh, receiveLot, adjust, addOffer } = useStock(() => props.productId, () => props.presentationId)
await refresh()

const reasons = [
  { value: '', label: 'Escolha o motivo' },
  { value: 'Avaria', label: 'Avaria' },
  { value: 'Contagem', label: 'Contagem' },
  { value: 'Amostra', label: 'Amostra' },
  { value: 'Outro', label: 'Outro' },
]

const today = () => new Date().toISOString().slice(0, 10)
const mode = ref<'none' | 'lot' | 'adjust' | 'offer'>('none')
const busy = ref(false)

// Receber lote
const lot = reactive({ quantity: '', date: today(), cost: '' })
const lotErrors = ref<Record<string, string>>({})
const confirmingLot = ref(false)

function askLot() {
  lotErrors.value = {}
  confirmingLot.value = true
}

async function saveLot() {
  busy.value = true
  const error = await receiveLot({
    quantity: Number(lot.quantity.trim() === '' ? Number.NaN : lot.quantity),
    receivedAt: new Date(`${lot.date}T00:00:00`).toISOString(),
    unitCostCents: parseBRL(lot.cost) as number,
  })
  busy.value = false
  if (error) {
    lotErrors.value = error.fields
    if (!Object.keys(error.fields).length) lotErrors.value = { form: error.message }
    return
  }
  Object.assign(lot, { quantity: '', date: today(), cost: '' })
  mode.value = 'none'
}

// Ajustar estoque
const adj = reactive({ delta: '', reason: '', note: '' })
const adjErrors = ref<Record<string, string>>({})

async function saveAdjust() {
  adjErrors.value = {}
  if (!adj.reason) {
    adjErrors.value = { reason: 'Informe o motivo.' }
    return
  }
  busy.value = true
  const note = adj.note.trim()
  const error = await adjust({
    delta: Number(adj.delta.trim() === '' ? Number.NaN : adj.delta.replace('+', '')),
    reason: note ? `${adj.reason}: ${note}` : adj.reason,
  })
  busy.value = false
  if (error) {
    adjErrors.value = Object.keys(error.fields).length ? error.fields : { form: error.message }
    return
  }
  Object.assign(adj, { delta: '', reason: '', note: '' })
  mode.value = 'none'
}

// Nova oferta de encomenda
const offerErrors = ref<Record<string, string>>({})
const toast = useToast()

async function saveOffer(offer: Parameters<typeof addOffer>[0]) {
  busy.value = true
  offerErrors.value = {}
  const error = await addOffer(offer)
  busy.value = false
  if (error) {
    offerErrors.value = Object.keys(error.fields).length ? error.fields : { form: error.message }
    return
  }
  toast.show({ message: 'Oferta de encomenda salva' })
  mode.value = 'none'
}

const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR')
const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
</script>

<template>
  <section
    class="stock"
    :aria-label="`Estoque: ${label}`"
  >
    <h2 class="stock__title">
      Estoque: {{ label }}
    </h2>

    <p
      v-if="loadError"
      class="stock__error"
      role="alert"
    >
      {{ loadError }}
      <UiButton
        variant="soft"
        size="sm"
        @click="refresh()"
      >
        Tentar de novo
      </UiButton>
    </p>

    <div
      v-if="stock"
      class="stock__summary"
    >
      <CatalogAvailability
        :availability="stock.availability"
        :signups="stock.availability.state === 'interest_list' ? interest.length : undefined"
        variant="detail"
      />
      <p class="stock__balance">
        Saldo disponível: <strong data-testid="balance">{{ stock.quantity }}</strong>
      </p>
    </div>

    <div class="stock__actions">
      <UiButton
        variant="soft"
        size="sm"
        :aria-expanded="mode === 'lot'"
        @click="mode = mode === 'lot' ? 'none' : 'lot'"
      >
        Receber lote
      </UiButton>
      <UiButton
        variant="soft"
        size="sm"
        :aria-expanded="mode === 'adjust'"
        @click="mode = mode === 'adjust' ? 'none' : 'adjust'"
      >
        Ajustar estoque
      </UiButton>
      <UiButton
        variant="soft"
        size="sm"
        :aria-expanded="mode === 'offer'"
        @click="mode = mode === 'offer' ? 'none' : 'offer'"
      >
        Nova oferta de encomenda
      </UiButton>
    </div>

    <AdminOfferForm
      v-if="mode === 'offer'"
      :errors="offerErrors"
      :busy="busy"
      @submit="saveOffer"
    />

    <form
      v-if="mode === 'lot'"
      class="stock__form"
      novalidate
      :aria-label="`Receber lote: ${label}`"
      @submit.prevent="askLot"
    >
      <UiField
        v-slot="f"
        label="Quantidade recebida"
        :error="lotErrors.quantity"
      >
        <UiInput
          :id="f.id"
          v-model="lot.quantity"
          inputmode="numeric"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Data de recebimento"
        :error="lotErrors.receivedAt"
      >
        <UiInput
          :id="f.id"
          v-model="lot.date"
          type="date"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Custo unitário (R$)"
        hint="Ex.: 12,50"
        :error="lotErrors.unitCostCents"
      >
        <UiInput
          :id="f.id"
          v-model="lot.cost"
          inputmode="decimal"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <p
        v-if="lotErrors.form"
        class="stock__error"
        role="alert"
      >
        {{ lotErrors.form }}
      </p>
      <UiButton
        type="submit"
        :loading="busy"
      >
        Gravar lote
      </UiButton>
    </form>

    <form
      v-if="mode === 'adjust'"
      class="stock__form"
      novalidate
      :aria-label="`Ajustar estoque: ${label}`"
      @submit.prevent="saveAdjust"
    >
      <UiField
        v-slot="f"
        label="Ajuste (use − para tirar)"
        hint="Ex.: -2 ou +5"
        :error="adjErrors.delta"
      >
        <UiInput
          :id="f.id"
          v-model="adj.delta"
          inputmode="numeric"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Motivo"
        :error="adjErrors.reason"
      >
        <UiSelect
          :id="f.id"
          v-model="adj.reason"
          :options="reasons"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Observação"
      >
        <UiInput
          :id="f.id"
          v-model="adj.note"
          autocomplete="off"
        />
      </UiField>
      <p
        v-if="adjErrors.form"
        class="stock__error"
        role="alert"
      >
        {{ adjErrors.form }}<template v-if="stock">
          Saldo atual: {{ stock.quantity }}.
        </template>
      </p>
      <UiButton
        type="submit"
        :loading="busy"
      >
        Gravar ajuste
      </UiButton>
    </form>

    <UiConfirm
      v-model:open="confirmingLot"
      title="Gravar este lote?"
      :text="`Receber ${lot.quantity || '?'} un. a R$ ${lot.cost || '?'} cada. Um lote gravado não pode ser editado.`"
      confirm-label="Gravar lote"
      @confirm="saveLot"
    />

    <AdminInterestList
      v-if="stock?.availability.state === 'interest_list' || interest.length"
      :items="interest"
      :filename="`interesse-${presentationId}`"
    />

    <h3 class="stock__history-title">
      Histórico
    </h3>
    <p
      v-if="!history.length"
      class="stock__empty"
    >
      Nenhum lote ou ajuste ainda.
    </p>
    <ul
      v-else
      class="stock__history"
    >
      <li
        v-for="entry in history"
        :key="entry.id"
        class="stock__entry"
      >
        <template v-if="entry.type === 'lot'">
          <span class="stock__entry-date">{{ date(entry.receivedAt) }}</span>
          Lote recebido: <strong>{{ signed(entry.quantity) }}</strong> un., custo R$ {{ formatBRLInput(entry.unitCostCents) }}
        </template>
        <template v-else>
          <span class="stock__entry-date">{{ date(entry.createdAt) }}</span>
          Ajuste: <strong>{{ signed(entry.delta) }}</strong>, {{ entry.reason }} ({{ entry.author }})
        </template>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.stock {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-4);
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-lg);
}

.stock__title,
.stock__history-title {
  margin: 0;
  font-size: var(--fg-font-size-lg);
}

.stock__history-title {
  font-size: var(--fg-font-size-md);
}

.stock__summary {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-3);
  align-items: center;
}

.stock__balance,
.stock__empty {
  margin: 0;
}

.stock__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}

.stock__form {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-3);
  background-color: var(--fg-surface-raised);
  border-radius: var(--fg-radius-lg);
}

.stock__error {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
  align-items: center;
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-danger);
}

.stock__history {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
  padding: 0;
  margin: 0;
  list-style: none;
}

.stock__entry-date {
  margin-inline-end: var(--fg-space-2);
  color: var(--fg-text-secondary);
}
</style>
