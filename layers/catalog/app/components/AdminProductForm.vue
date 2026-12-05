<script setup lang="ts">
import { accordSchema, occasionSchema } from '#catalog/schemas/product'
import { newPresentation, suggestedSlug, type ProductForm } from '../utils/adminForm'
import { abParticipationLabels, accordLabels, levelText, occasionLabels, presentationKindLabels, sensoryLabels } from '../utils/labels'

/** Campos do perfume. Só mostra e edita: salvar, publicar e erros são de quem usa. */
const form = defineModel<ProductForm>({ required: true })

defineProps<{
  /** Erros por campo, pelo caminho ("name", "presentations.0.volumeMl"). */
  errors: Record<string, string>
  disabled?: boolean
}>()

const accords = accordSchema.options
const occasions = occasionSchema.options
const kindOptions = Object.entries(presentationKindLabels).map(([value, label]) => ({ value, label }))
const abOptions = Object.entries(abParticipationLabels).map(([value, label]) => ({ value, label }))
const profileKeys = Object.keys(sensoryLabels) as Array<keyof typeof sensoryLabels>

function toggle<T>(list: T[], value: T) {
  const i = list.indexOf(value)
  if (i === -1) list.push(value)
  else list.splice(i, 1)
}

const useSuggestedSlug = () => {
  form.value.slug = suggestedSlug(form.value)
  form.value.slugTouched = false
}
</script>

<template>
  <div class="form">
    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Identificação
      </legend>
      <UiField
        v-slot="f"
        label="Marca"
        :error="errors.brand"
      >
        <UiInput
          :id="f.id"
          v-model="form.brand"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Nome"
        :error="errors.name"
      >
        <UiInput
          :id="f.id"
          v-model="form.name"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Versão"
        hint="Ex.: Eau de Parfum. Deixe vazio se não houver."
        :error="errors.version"
      >
        <UiInput
          :id="f.id"
          v-model="form.version"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Endereço (slug)"
        hint="Parte do link do perfume. Acompanha o nome até você editar."
        :error="errors.slug"
      >
        <UiInput
          :id="f.id"
          v-model="form.slug"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
          autocapitalize="none"
          @input="form.slugTouched = true"
        />
      </UiField>
      <UiButton
        v-if="form.slugTouched && form.slug !== suggestedSlug(form)"
        variant="ghost"
        size="sm"
        @click="useSuggestedSlug"
      >
        Usar o endereço sugerido
      </UiButton>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Descrição
      </legend>
      <UiField
        v-slot="f"
        label="Descrição própria"
        hint="Obrigatória para publicar. Escreva com as suas palavras."
        :error="errors.description"
      >
        <UiTextarea
          :id="f.id"
          v-model="form.description"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          rows="4"
        />
      </UiField>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Notas olfativas
      </legend>
      <UiField
        v-slot="f"
        label="Saída"
        hint="Separe por vírgula."
        :error="errors['notes.top']"
      >
        <UiInput
          :id="f.id"
          v-model="form.notesTop"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Coração"
        :error="errors['notes.heart']"
      >
        <UiInput
          :id="f.id"
          v-model="form.notesHeart"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Fundo"
        :error="errors['notes.base']"
      >
        <UiInput
          :id="f.id"
          v-model="form.notesBase"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Perfil sensorial
      </legend>
      <div
        v-for="key in profileKeys"
        :key="key"
        class="form__range"
      >
        <label
          :for="`profile-${key}`"
          class="form__range-label"
        >
          {{ sensoryLabels[key] }}
          <span class="form__range-value">{{ levelText(form.profile[key]) }} ({{ Math.round(form.profile[key] * 100) }}%)</span>
        </label>
        <input
          :id="`profile-${key}`"
          v-model.number="form.profile[key]"
          type="range"
          min="0"
          max="1"
          step="0.05"
          class="form__slider"
          :aria-valuetext="`${levelText(form.profile[key])}, ${Math.round(form.profile[key] * 100)}%`"
        >
      </div>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Acordes
      </legend>
      <div class="form__checks">
        <label
          v-for="accord in accords"
          :key="accord"
          class="form__check"
        >
          <input
            type="checkbox"
            :checked="form.accords.includes(accord)"
            @change="toggle(form.accords, accord)"
          >
          {{ accordLabels[accord] }}
        </label>
      </div>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Ocasiões
      </legend>
      <div class="form__checks">
        <label
          v-for="occasion in occasions"
          :key="occasion"
          class="form__check"
        >
          <input
            type="checkbox"
            :checked="form.occasions.includes(occasion)"
            @change="toggle(form.occasions, occasion)"
          >
          {{ occasionLabels[occasion] }}
        </label>
      </div>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Fonte e imagens
      </legend>
      <UiField
        v-slot="f"
        label="Página oficial da fonte (URL)"
        :error="errors.sourceUrl"
      >
        <UiInput
          :id="f.id"
          v-model="form.sourceUrl"
          type="url"
          inputmode="url"
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
          autocomplete="off"
        />
      </UiField>

      <div
        v-for="(image, index) in form.images"
        :key="index"
        class="form__row"
      >
        <UiField
          v-slot="f"
          :label="`Imagem ${index + 1}: URL`"
          :error="errors[`images.${index}.url`]"
        >
          <UiInput
            :id="f.id"
            v-model="image.url"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Imagem ${index + 1}: texto alternativo`"
          :error="errors[`images.${index}.alt`]"
        >
          <UiInput
            :id="f.id"
            v-model="image.alt"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Imagem ${index + 1}: crédito`"
        >
          <UiInput
            :id="f.id"
            v-model="image.credit"
            autocomplete="off"
          />
        </UiField>
        <UiButton
          variant="ghost"
          size="sm"
          @click="form.images.splice(index, 1)"
        >
          Remover imagem {{ index + 1 }}
        </UiButton>
      </div>
      <UiButton
        variant="soft"
        size="sm"
        @click="form.images.push({ url: '', alt: '', credit: '' })"
      >
        Adicionar imagem
      </UiButton>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Participação no teste
      </legend>
      <UiField
        v-slot="f"
        label="Quem vê este perfume"
        hint="A variante A não vê perfumes marcados como “Só na variante B”."
      >
        <UiSelect
          :id="f.id"
          v-model="form.abParticipation"
          :options="abOptions"
          :aria-describedby="f.describedby"
        />
      </UiField>
    </fieldset>

    <fieldset
      class="form__group"
      :disabled="disabled"
    >
      <legend class="form__legend">
        Apresentações
      </legend>
      <p
        v-if="errors.presentations"
        class="form__error"
        role="alert"
      >
        {{ errors.presentations }}
      </p>

      <div
        v-for="(presentation, index) in form.presentations"
        :key="presentation.id ?? index"
        class="form__row"
      >
        <UiField
          v-slot="f"
          :label="`Apresentação ${index + 1}: tipo`"
        >
          <UiSelect
            :id="f.id"
            v-model="presentation.kind"
            :options="kindOptions"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Apresentação ${index + 1}: volume (ml)`"
          :error="errors[`presentations.${index}.volumeMl`]"
        >
          <UiInput
            :id="f.id"
            v-model="presentation.volumeMl"
            inputmode="decimal"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Apresentação ${index + 1}: preço (R$)`"
          hint="Ex.: 1.299,90"
          :error="errors[`presentations.${index}.priceCents`]"
        >
          <UiInput
            :id="f.id"
            v-model="presentation.price"
            inputmode="decimal"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Apresentação ${index + 1}: dias úteis para enviar`"
          :error="errors[`presentations.${index}.dispatchDays`]"
        >
          <UiInput
            :id="f.id"
            v-model="presentation.dispatchDays"
            inputmode="numeric"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiField
          v-slot="f"
          :label="`Apresentação ${index + 1}: mínimo para formar lote`"
          hint="Vazio = sem lista de interesse."
          :error="errors[`presentations.${index}.interestLotMinimum`]"
        >
          <UiInput
            :id="f.id"
            v-model="presentation.interestLotMinimum"
            inputmode="numeric"
            :invalid="f.invalid"
            :aria-describedby="f.describedby"
            autocomplete="off"
          />
        </UiField>
        <UiButton
          v-if="form.presentations.length > 1 && !presentation.id"
          variant="ghost"
          size="sm"
          @click="form.presentations.splice(index, 1)"
        >
          Remover apresentação {{ index + 1 }}
        </UiButton>
      </div>
      <UiButton
        variant="soft"
        size="sm"
        @click="form.presentations.push(newPresentation())"
      >
        Adicionar apresentação
      </UiButton>
    </fieldset>
  </div>
</template>

<style scoped>
.form {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-6);
}

.form__group {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  min-width: 0;
  padding: 0;
  margin: 0;
  border: 0;
}

.form__legend {
  padding: 0;
  margin-block-end: var(--fg-space-3);
  font-size: var(--fg-font-size-lg);
  font-weight: var(--fg-font-weight-semibold);
}

.form__row {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
  padding: var(--fg-space-3);
  background-color: var(--fg-surface-sunken);
  border-radius: var(--fg-radius-lg);
}

.form__range {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-1);
}

.form__range-label {
  display: flex;
  gap: var(--fg-space-2);
  justify-content: space-between;
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-medium);
}

.form__range-value {
  font-weight: var(--fg-font-weight-regular);
  color: var(--fg-text-secondary);
}

.form__slider {
  width: 100%;
  min-height: var(--fg-tap-target);
  accent-color: var(--fg-border-accent);
}

.form__checks {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
  gap: var(--fg-space-1);
}

.form__check {
  display: flex;
  gap: var(--fg-space-2);
  align-items: center;
  min-height: var(--fg-tap-target);
}

.form__check input {
  accent-color: var(--fg-border-accent);
}

.form__error {
  margin: 0;
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-danger);
}

@media (width >= 1024px) {
  .form__row {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr));
    align-items: start;
  }
}
</style>
