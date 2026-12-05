<script setup lang="ts">
// Vitrine dos primitivos Ui* para revisão visual no QA.
// Só existe com `runtimeConfig.public.showUi` ligada (QA); sem a flag, responde 404.
if (!useRuntimeConfig().public.showUi) {
  throw createError({ statusCode: 404, statusMessage: 'Not Found', fatal: true })
}

useSeoMeta({ title: 'Fulgoor — primitivos de UI', robots: 'noindex, nofollow' })

const moods = ['Fresco e marcante', 'Perfumes árabes', 'Para usar à noite', 'Doce e aveludado']
const selectedMoods = ref<string[]>(['Perfumes árabes'])
const toggle = (mood: string) => {
  selectedMoods.value = selectedMoods.value.includes(mood)
    ? selectedMoods.value.filter(m => m !== mood)
    : [...selectedMoods.value, mood]
}

const cartCount = ref(2)

const formName = ref('')
const formKind = ref('decant')
const formNotes = ref('')
const confirming = ref(false)

const toast = useToast()
const showToast = () => toast.show({ message: 'Adicionado ao kit', actions: [{ label: 'Ver kit', onClick: () => {} }, { label: 'Desfazer', onClick: () => {} }] })

// Simula o ciclo do composer: sending → streaming → idle, e o pai limpa o texto.
const draft = ref('')
const composerState = ref<'idle' | 'sending' | 'streaming'>('idle')
let composerTimer: ReturnType<typeof setTimeout> | undefined
const fakeSend = () => {
  composerState.value = 'sending'
  composerTimer = setTimeout(() => {
    draft.value = ''
    composerState.value = 'streaming'
    composerTimer = setTimeout(() => (composerState.value = 'idle'), 3000)
  }, 800)
}
onBeforeUnmount(() => clearTimeout(composerTimer))

const sending = ref(false)
const send = () => {
  sending.value = true
  setTimeout(() => (sending.value = false), 1500)
}
</script>

<template>
  <div class="showcase">
    <h1 class="showcase__title">
      Primitivos de UI
    </h1>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiToast
      </h2>
      <UiButton @click="showToast">
        Mostrar aviso
      </UiButton>
      <UiToast
        message="Adicionado ao kit"
        :actions="[{ label: 'Ver kit', onClick: () => {} }, { label: 'Desfazer', onClick: () => {} }]"
      />
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiButton
      </h2>
      <UiButton block>
        Adicionar decante
      </UiButton>
      <div class="showcase__row">
        <UiButton
          variant="soft"
          size="sm"
        >
          Comparar fragrâncias
        </UiButton>
        <UiButton
          variant="ghost"
          size="sm"
        >
          Cancelar
        </UiButton>
      </div>
      <div class="showcase__row">
        <UiButton
          variant="soft"
          :loading="sending"
          @click="send"
        >
          Enviar (clique)
          <template #trailing>
            <Icon name="lucide:arrow-right" />
          </template>
        </UiButton>
        <UiButton disabled>
          Desabilitado
        </UiButton>
      </div>
      <UiButton
        to="/"
        variant="ghost"
      >
        <template #leading>
          <Icon name="lucide:arrow-left" />
        </template>
        Voltar para a home (link)
      </UiButton>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiChip — resposta rápida
      </h2>
      <div
        class="showcase__chips"
        role="group"
        aria-label="Sugestões de resposta"
      >
        <UiChip
          v-for="mood in moods"
          :key="mood"
        >
          {{ mood }}
        </UiChip>
      </div>

      <h2 class="showcase__label">
        UiChip — filtro (toggle)
      </h2>
      <div
        class="showcase__chips"
        role="group"
        aria-label="Filtros"
      >
        <UiChip
          v-for="mood in moods"
          :key="mood"
          :selected="selectedMoods.includes(mood)"
          @click="toggle(mood)"
        >
          {{ mood }}
        </UiChip>
      </div>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiCard
      </h2>
      <UiCard>
        <p>Vidro — bolha da IA e cards dentro da conversa.</p>
      </UiCard>
      <UiCard surface="raised">
        <p>Raised — decisão (card de recomendação, composer).</p>
      </UiCard>
      <UiCard surface="sunken">
        <p>Sunken — vazio / placeholder.</p>
      </UiCard>
      <UiCard
        interactive
        as="article"
      >
        <NuxtLink
          to="/"
          class="stretched-link showcase__card-link"
        >
          Card interativo
        </NuxtLink>
        <p>O card inteiro é clicável; navegue com Tab para ver o foco.</p>
      </UiCard>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiIcon e UiIconButton
      </h2>
      <div class="showcase__row">
        <UiIcon name="lucide:sparkles" />
        <UiIcon
          name="lucide:check"
          label="Disponível"
        />
      </div>
      <div class="showcase__row">
        <UiIconButton
          label="Abrir menu"
          icon="lucide:menu"
        />
        <UiIconButton
          label="Voltar para a home"
          icon="lucide:arrow-left"
          to="/"
        />
        <UiIconButton
          label="Carrinho"
          icon="lucide:shopping-bag"
          :badge="cartCount"
          @click="cartCount++"
        />
        <UiIconButton
          label="Ver perfume"
          icon="lucide:arrow-right"
          variant="soft"
        />
        <UiIconButton
          label="Indisponível"
          icon="lucide:x"
          disabled
        />
      </div>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiAvatar
      </h2>
      <div class="showcase__row">
        <UiAvatar size="sm" />
        <UiAvatar label="Fulgoor" />
      </div>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiSectionLabel
      </h2>
      <UiSectionLabel as="p">
        Como funciona
      </UiSectionLabel>
      <UiSectionLabel as="p">
        Notas
      </UiSectionLabel>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiField, UiInput, UiSelect, UiTextarea e UiConfirm
      </h2>
      <UiField
        v-slot="f"
        label="Nome"
        hint="Como aparece na embalagem."
      >
        <UiInput
          :id="f.id"
          v-model="formName"
          :aria-describedby="f.describedby"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Com erro"
        error="Informe o nome."
      >
        <UiInput
          :id="f.id"
          model-value=""
          :invalid="f.invalid"
          :aria-describedby="f.describedby"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Tipo"
      >
        <UiSelect
          :id="f.id"
          v-model="formKind"
          :options="[{ value: 'decant', label: 'Decant' }, { value: 'bottle', label: 'Frasco' }]"
        />
      </UiField>
      <UiField
        v-slot="f"
        label="Descrição"
      >
        <UiTextarea
          :id="f.id"
          v-model="formNotes"
        />
      </UiField>
      <UiButton
        variant="soft"
        @click="confirming = true"
      >
        Abrir confirmação
      </UiButton>
      <UiConfirm
        v-model:open="confirming"
        title="Desativar este perfume?"
        text="O cliente deixa de ver este perfume."
        confirm-label="Desativar"
      />
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiPrice
      </h2>
      <UiPrice :cents="20000" />
      <UiPrice
        :cents="129990"
        size="lg"
      />
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiImage e UiSkeleton
      </h2>
      <div class="showcase__grid">
        <UiImage
          src="/amostras/frasco.svg"
          alt="Frasco de perfume ilustrado"
          ratio="1/1"
          sizes="160px"
        />
        <UiImage
          :src="null"
          alt="Perfume sem foto"
          ratio="1/1"
        />
        <UiImage
          src="/amostras/nao-existe.webp"
          alt="Foto que falhou ao carregar"
          ratio="1/1"
        />
      </div>
      <UiImage
        src="/amostras/frasco.svg"
        alt=""
        ratio="16/9"
        radius="lg"
      />
      <div class="showcase__skeletons">
        <UiSkeleton
          shape="circle"
          class="showcase__skeleton-avatar"
        />
        <UiSkeleton shape="text" />
        <UiSkeleton
          shape="text"
          class="showcase__skeleton-short"
        />
        <div class="showcase__skeleton-box">
          <UiSkeleton />
        </div>
      </div>
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        ConversationComposer
      </h2>
      <p class="showcase__hint">
        Pronto (envie para alternar o placeholder; no desktop, Enter envia):
      </p>
      <ConversationComposer
        v-model="draft"
        :state="composerState"
        @submit="fakeSend"
        @stop="composerState = 'idle'"
      />
      <p class="showcase__hint">
        Enviando:
      </p>
      <ConversationComposer
        model-value="Quero algo doce para a noite"
        state="sending"
      />
      <p class="showcase__hint">
        Recebendo resposta (Parar ou Esc):
      </p>
      <ConversationComposer state="streaming" />
    </section>

    <section class="showcase__section">
      <h2 class="showcase__label">
        UiMeter
      </h2>
      <UiMeter
        label="Doçura"
        :value="0.5"
      />
      <UiMeter
        label="Frescor"
        :value="0.8"
      />
      <UiMeter
        label="Intensidade"
        :value="0.25"
        value-text="baixa"
      />
    </section>
  </div>
</template>

<style scoped>
.showcase {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-8);
  padding-block: var(--fg-space-6) var(--fg-space-16);
}

.showcase__title {
  font-size: var(--fg-font-size-2xl);
  font-weight: var(--fg-font-weight-medium);
}

.showcase__section {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-3);
}

.showcase__label {
  font-size: var(--fg-font-size-sm);
  font-weight: var(--fg-font-weight-semibold);
  letter-spacing: var(--fg-letter-spacing-caps);
  text-transform: uppercase;
}

.showcase__row,
.showcase__chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}

.showcase__grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--fg-space-2);
}

.showcase__skeletons {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
}

.showcase__skeleton-avatar {
  width: var(--fg-avatar-size-md);
}

.showcase__skeleton-short {
  width: 60%;
}

.showcase__skeleton-box {
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--fg-radius-md);
}

.showcase__hint {
  font-size: var(--fg-font-size-sm);
  color: var(--fg-text-secondary);
}

.showcase__card-link {
  font-weight: var(--fg-font-weight-semibold);
  color: var(--fg-text-primary);
  text-decoration: none;
}
</style>
