<script setup lang="ts">
import type { AdminProduct } from '#catalog/types/admin'

/**
 * Formulário de perfume com as ações do painel (MIR-87). Cria quando `initial` é nulo.
 * Não decide regra de publicação: mostra o que a API devolve.
 */
const props = defineProps<{ initial: AdminProduct | null }>()

const editor = useProductEditor(props.initial)
const { form, meta, fieldErrors, formError, stale, busy, dirty } = editor

const isNew = computed(() => !meta.value.id)
// Estoque só existe para apresentações já gravadas (têm id).
const savedPresentations = computed(() => form.value.presentations.filter(p => p.id))
const working = computed(() => busy.value !== null)

// Depois de criar, a rota passa a ser a do perfume (sem perder o histórico anterior).
async function afterCreate(wasNew: boolean) {
  if (wasNew && meta.value.id) await navigateTo(`/admin/perfumes/${meta.value.id}`, { replace: true })
}

async function onSave() {
  const wasNew = isNew.value
  if (await editor.save()) await afterCreate(wasNew)
}

async function onPublish() {
  const wasNew = isNew.value
  // Rascunho salvo mesmo que a publicação seja recusada: a rota já muda para o perfume.
  const ok = await editor.publish()
  if (ok || meta.value.id) await afterCreate(wasNew)
}

// Desativar pede confirmação.
const confirmingDeactivate = ref(false)
const onDeactivate = async () => void (await editor.deactivate())

// Sair com alterações não salvas pede confirmação.
const confirmingLeave = ref(false)
let leaveTarget: string | null = null
// Guarda no roteador (vale também quando o formulário não é o componente da rota).
const stopGuard = useRouter().beforeEach((to) => {
  if (!dirty.value) return true
  leaveTarget = to.fullPath
  confirmingLeave.value = true
  return false
})
onBeforeUnmount(stopGuard)
async function leave() {
  editor.markClean()
  if (leaveTarget) await navigateTo(leaveTarget)
}

function warnUnload(event: BeforeUnloadEvent) {
  if (dirty.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warnUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnUnload))

defineExpose({ editor })
</script>

<template>
  <div class="editor">
    <header class="editor__head">
      <h1 class="editor__title">
        {{ isNew ? 'Novo perfume' : form.name || 'Perfume' }}
      </h1>
      <CatalogAdminStatus :status="meta.status" />
    </header>

    <div
      v-if="stale"
      class="editor__alert"
      role="alert"
    >
      <p>Outra pessoa alterou este perfume. Você pode recarregar a versão atual e manter o que digitou: ao salvar, suas alterações substituem as dela.</p>
      <UiButton
        variant="soft"
        size="sm"
        @click="editor.reloadKeepingText()"
      >
        Recarregar e manter meu texto
      </UiButton>
    </div>

    <p
      v-if="formError"
      class="editor__alert"
      role="alert"
    >
      {{ formError }}
    </p>

    <CatalogAdminProductForm
      v-model="form"
      :errors="fieldErrors"
      :disabled="working"
    />

    <div class="editor__actions">
      <template v-if="meta.status === 'draft'">
        <UiButton
          variant="soft"
          :loading="busy === 'save'"
          :disabled="working"
          @click="onSave"
        >
          Salvar rascunho
        </UiButton>
        <UiButton
          :loading="busy === 'publish'"
          :disabled="working"
          @click="onPublish"
        >
          Publicar
        </UiButton>
      </template>
      <template v-else>
        <UiButton
          variant="soft"
          :loading="busy === 'save'"
          :disabled="working"
          @click="onSave"
        >
          Salvar alterações
        </UiButton>
        <UiButton
          v-if="meta.status === 'published'"
          variant="ghost"
          :loading="busy === 'deactivate'"
          :disabled="working"
          @click="confirmingDeactivate = true"
        >
          Desativar
        </UiButton>
        <UiButton
          v-else
          :loading="busy === 'publish'"
          :disabled="working"
          @click="onPublish"
        >
          Reativar
        </UiButton>
      </template>
    </div>

    <section
      v-if="meta.id && savedPresentations.length"
      class="editor__stock"
    >
      <AdminStockPanel
        v-for="pr in savedPresentations"
        :key="pr.id"
        :product-id="meta.id"
        :presentation-id="pr.id!"
        :label="`${pr.kind === 'decant' ? 'Decant' : 'Frasco'} ${pr.volumeMl} ml`"
      />
    </section>

    <UiConfirm
      v-model:open="confirmingDeactivate"
      title="Desativar este perfume?"
      text="O cliente e o Qwen deixam de ver este perfume. Você pode reativar depois."
      confirm-label="Desativar"
      @confirm="onDeactivate"
    />
    <UiConfirm
      v-model:open="confirmingLeave"
      title="Sair sem salvar?"
      text="Você tem alterações que ainda não foram salvas."
      confirm-label="Sair sem salvar"
      cancel-label="Continuar editando"
      @confirm="leave"
    />
  </div>
</template>

<style scoped>
.editor {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-6);
  max-width: var(--fg-width-thread);
}

.editor__head {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-3);
  align-items: center;
}

.editor__title {
  margin: 0;
  font-size: var(--fg-font-size-2xl);
  overflow-wrap: anywhere;
}

.editor__alert {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-2);
  align-items: flex-start;
  padding: var(--fg-space-3);
  margin: 0;
  color: var(--fg-text-primary);
  background-color: var(--fg-surface-accent);
  border-radius: var(--fg-radius-lg);
}

.editor__alert p {
  margin: 0;
}

.editor__stock {
  display: flex;
  flex-direction: column;
  gap: var(--fg-space-4);
}

.editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--fg-space-2);
}
</style>
