// Estado e ações do formulário de perfume do painel (MIR-87): salvar rascunho, publicar,
// desativar, erros por campo, `stale_write` sem perder o texto e alterações não salvas.
import type { AdminProduct, ProductStatus } from '#catalog/types/admin'
import { emptyForm, formFromProduct, parseAdminError, suggestedSlug, toInput, type AdminApiError, type ProductForm } from '../utils/adminForm'

type Busy = 'save' | 'publish' | 'deactivate' | null

export function useProductEditor(initial: AdminProduct | null) {
  const toast = useToast()

  const form = ref<ProductForm>(initial ? formFromProduct(initial) : emptyForm())
  const meta = ref<{ id: string | null, status: ProductStatus, updatedAt: string | null }>({
    id: initial?.id ?? null,
    status: initial?.status ?? 'draft',
    updatedAt: initial?.updatedAt ?? null,
  })
  const snapshot = ref(JSON.stringify(form.value))
  const fieldErrors = ref<Record<string, string>>({})
  /** Erro que não é de um campo (ex.: "Escreva a descrição antes de publicar."). */
  const formError = ref('')
  const stale = ref(false)
  const busy = ref<Busy>(null)

  const dirty = computed(() => JSON.stringify(form.value) !== snapshot.value)
  const markClean = () => (snapshot.value = JSON.stringify(form.value))

  // O endereço acompanha o nome até a pessoa editá-lo.
  watch(() => [form.value.brand, form.value.name, form.value.version], () => {
    if (!form.value.slugTouched) form.value.slug = suggestedSlug(form.value)
  })

  function clearErrors() {
    fieldErrors.value = {}
    formError.value = ''
    stale.value = false
  }

  function adopt(product: AdminProduct) {
    meta.value = { id: product.id, status: product.status, updatedAt: product.updatedAt }
  }

  function fail(err: AdminApiError) {
    fieldErrors.value = err.fields
    if (err.code === 'stale_write') stale.value = true
    else if (!Object.keys(err.fields).length || err.code === 'validation_error') formError.value = err.message
  }

  async function persist(): Promise<AdminProduct | null> {
    clearErrors()
    try {
      const product = meta.value.id
        ? await $fetch<AdminProduct>(`/api/admin/products/${meta.value.id}`, {
            method: 'PATCH',
            body: { ...toInput(form.value), expectedUpdatedAt: meta.value.updatedAt },
          })
        : await $fetch<AdminProduct>('/api/admin/products', { method: 'POST', body: toInput(form.value) })
      adopt(product)
      markClean()
      return product
    }
    catch (err) {
      fail(parseAdminError(err))
      return null
    }
  }

  async function save(): Promise<boolean> {
    busy.value = 'save'
    try {
      const product = await persist()
      if (product) toast.show({ message: product.status === 'draft' ? 'Rascunho salvo' : 'Alterações salvas' })
      return !!product
    }
    finally {
      busy.value = null
    }
  }

  /** Salva e publica. Se a publicação for recusada, o rascunho fica salvo e o motivo aparece. */
  async function publish(): Promise<boolean> {
    busy.value = 'publish'
    try {
      const saved = await persist()
      if (!saved) return false
      try {
        adopt(await $fetch<AdminProduct>(`/api/admin/products/${saved.id}/publish`, { method: 'POST' }))
        toast.show({ message: 'Perfume publicado' })
        return true
      }
      catch (err) {
        fail(parseAdminError(err))
        return false
      }
    }
    finally {
      busy.value = null
    }
  }

  async function deactivate(): Promise<boolean> {
    if (!meta.value.id) return false
    busy.value = 'deactivate'
    clearErrors()
    try {
      adopt(await $fetch<AdminProduct>(`/api/admin/products/${meta.value.id}/deactivate`, { method: 'POST' }))
      toast.show({ message: 'Perfume desativado' })
      return true
    }
    catch (err) {
      fail(parseAdminError(err))
      return false
    }
    finally {
      busy.value = null
    }
  }

  /** `stale_write`: busca a versão atual só para saber o `updatedAt`; o texto digitado fica. */
  async function reloadKeepingText(): Promise<void> {
    if (!meta.value.id) return
    try {
      adopt(await $fetch<AdminProduct>(`/api/admin/products/${meta.value.id}`))
      stale.value = false
      toast.show({ message: 'Atualizado. Ao salvar, suas alterações substituem as de outra pessoa.' })
    }
    catch (err) {
      fail(parseAdminError(err))
    }
  }

  return { form, meta, fieldErrors, formError, stale, busy, dirty, markClean, save, publish, deactivate, reloadKeepingText }
}
