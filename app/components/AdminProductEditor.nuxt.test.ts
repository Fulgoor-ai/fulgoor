import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { isNavigationFailure, NavigationFailureType } from 'vue-router'
import { nextTick } from 'vue'
import { readBody, setResponseStatus, type H3Event } from 'h3'
import { exampleProducts } from '#catalog/examples/products'
import type { AdminProduct } from '#catalog/types/admin'
import UiConfirm from '../../layers/base/app/components/ui/Confirm.vue'
import Editor from './AdminProductEditor.vue'

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 5))
  }
}

const khamrah = exampleProducts.find(p => p.slug === 'khamrah')!
const adminProduct = (over: Partial<AdminProduct> = {}): AdminProduct => ({
  id: 'prd_1',
  status: 'draft',
  updatedAt: '2026-12-05T10:00:00.000Z',
  slug: khamrah.slug,
  brand: khamrah.brand,
  name: khamrah.name,
  version: khamrah.version,
  description: khamrah.description,
  notes: { top: ['canela'], heart: ['tâmara'], base: ['baunilha'] },
  profile: { sweetness: 0.8, freshness: 0.2, intensity: 0.7, longevity: 0.8 },
  accords: khamrah.accords,
  occasions: khamrah.occasions,
  sourceUrl: null,
  images: [],
  abParticipation: 'both',
  presentations: [{ id: 'pre_1', kind: 'decant', volumeMl: 5, priceCents: 3900, dispatchDays: 1, interestLotMinimum: null, stockQuantity: 3, availability: { state: 'ready', dispatchDays: 1, lowStock: false } }],
  ...over,
} as AdminProduct)

const calls: Array<{ path: string, body?: unknown }> = []
let responses: Record<string, (event: H3Event) => unknown> = {}

const route = (path: string, method: 'POST' | 'PATCH' | 'GET') =>
  registerEndpoint(path, {
    method,
    handler: async (event) => {
      const body = method === 'GET' ? undefined : await readBody(event)
      // GET é leitura do painel de estoque; só gravações entram em `calls`.
      if (method !== 'GET') calls.push({ path: `${method} ${path}`, body })
      const respond = responses[`${method} ${path}`] ?? (method === 'GET' ? () => adminProduct() : undefined)
      if (!respond) throw createError({ statusCode: 500, statusMessage: 'sem resposta' })
      return respond(event)
    },
  })

route('/api/admin/products', 'POST')
route('/api/admin/products/prd_1', 'PATCH')
route('/api/admin/products/prd_1', 'GET')
registerEndpoint('/api/admin/presentations/pre_1/stock-history', () => ({ items: [] }))
route('/api/admin/products/prd_1/publish', 'POST')
route('/api/admin/products/prd_1/deactivate', 'POST')

/** Imita o contrato: status HTTP + corpo `{ code, message }`. */
const apiError = (statusCode: number, code: string, message: string) => (event: H3Event) => {
  setResponseStatus(event, statusCode)
  return { code, message }
}

beforeEach(() => {
  calls.length = 0
  responses = {}
  useToast().toasts.value.splice(0)
})
afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

// Desmontar solta o guarda de navegação de cada editor (senão um teste aborta a rota do outro).
const mounted: Array<{ unmount: () => void }> = []
afterEach(() => mounted.splice(0).forEach(w => w.unmount()))

async function open(initial: AdminProduct | null) {
  const w = await mountSuspended(Editor, { props: { initial }, attachTo: document.body })
  mounted.push(w)
  return w
}

/** Campo pelo texto do rótulo. */
const field = (w: Awaited<ReturnType<typeof open>>, label: string) => {
  const l = w.findAll('label').find(x => x.text() === label)
  if (!l) throw new Error(`rótulo não encontrado: ${label}`)
  return w.get(`#${CSS.escape(l.attributes('for')!)}`)
}
const button = (w: Awaited<ReturnType<typeof open>>, text: string) => w.findAll('button').find(b => b.text() === text)!

describe('AdminProductEditor', () => {
  it('novo: salva rascunho com o preço "1.299,90" como 129990 e o endereço sugerido', async () => {
    responses['POST /api/admin/products'] = () => adminProduct({ id: 'prd_1' })
    const w = await open(null)
    await field(w, 'Marca').setValue('Lattafa')
    await field(w, 'Nome').setValue('Khamrah')
    await field(w, 'Apresentação 1: preço (R$)').setValue('1.299,90')

    expect((field(w, 'Endereço (slug)').element as HTMLInputElement).value).toBe('khamrah')
    await button(w, 'Salvar rascunho').trigger('click')
    await until(() => calls.length > 0)

    const body = calls[0]!.body as { presentations: Array<{ priceCents: number }>, slug: string, brand: string }
    expect(body.presentations[0]!.priceCents).toBe(129990)
    expect(body.slug).toBe('khamrah')
    expect(body.brand).toBe('Lattafa')
    await until(() => useToast().toasts.value.some(t => t.message === 'Rascunho salvo'))
  })

  it('publicar com campo faltando: o erro aparece no campo e nada some', async () => {
    responses['POST /api/admin/products'] = apiError(400, 'validation_error', 'name: Informe o nome.')
    const w = await open(null)
    await field(w, 'Marca').setValue('Lattafa')
    await button(w, 'Publicar').trigger('click')
    await until(() => w.find('.field__error').exists())

    const error = w.get('.field__error')
    expect(error.text()).toBe('Informe o nome.')
    const name = field(w, 'Nome')
    expect(name.attributes('aria-invalid')).toBe('true')
    expect(name.attributes('aria-describedby')).toBe(error.attributes('id'))
    expect((field(w, 'Marca').element as HTMLInputElement).value).toBe('Lattafa')
    expect(calls.some(c => c.path.endsWith('/publish'))).toBe(false)
  })

  it('publicar recusado pela API (sem campo): rascunho salvo e motivo no formulário', async () => {
    responses['PATCH /api/admin/products/prd_1'] = () => adminProduct({ updatedAt: '2026-12-05T10:05:00.000Z' })
    responses['POST /api/admin/products/prd_1/publish'] = apiError(400, 'validation_error', 'Escreva a descrição antes de publicar.')
    const w = await open(adminProduct())
    await button(w, 'Publicar').trigger('click')
    await until(() => w.find('.editor__alert').exists())
    expect(w.get('.editor__alert').text()).toBe('Escreva a descrição antes de publicar.')
    expect(w.text()).toContain('Rascunho')
  })

  it('publicar com sucesso: vira Publicado', async () => {
    responses['PATCH /api/admin/products/prd_1'] = () => adminProduct({ updatedAt: '2026-12-05T10:05:00.000Z' })
    responses['POST /api/admin/products/prd_1/publish'] = () => adminProduct({ status: 'published', updatedAt: '2026-12-05T10:06:00.000Z' })
    const w = await open(adminProduct())
    await button(w, 'Publicar').trigger('click')
    await until(() => w.find('.status--published').exists())
    expect(w.get('.status--published').text()).toBe('Publicado')
    expect(button(w, 'Desativar')).toBeTruthy()
    expect((calls[0]!.body as { expectedUpdatedAt: string }).expectedUpdatedAt).toBe('2026-12-05T10:00:00.000Z')
  })

  it('desativar só acontece depois da confirmação, que explica a consequência', async () => {
    responses['POST /api/admin/products/prd_1/deactivate'] = () => adminProduct({ status: 'inactive' })
    const w = await open(adminProduct({ status: 'published' }))
    await button(w, 'Desativar').trigger('click')
    const dialog = w.findAll('dialog').find(d => d.text().includes('Desativar este perfume?'))!
    expect(dialog.text()).toContain('O cliente e o Qwen deixam de ver este perfume')
    expect(calls).toHaveLength(0)

    await dialog.findAll('button').find(b => b.text() === 'Desativar')!.trigger('click')
    await until(() => w.find('.status--inactive').exists())
    expect(calls.map(c => c.path)).toEqual(['POST /api/admin/products/prd_1/deactivate'])
    expect(button(w, 'Reativar')).toBeTruthy()
  })

  it('stale_write: avisa, mantém o texto digitado e oferece recarregar sem perdê-lo', async () => {
    responses['PATCH /api/admin/products/prd_1'] = apiError(409, 'stale_write', 'Este perfume foi alterado por outra pessoa.')
    const w = await open(adminProduct())
    await field(w, 'Nome').setValue('Khamrah Edição Nova')
    await button(w, 'Salvar rascunho').trigger('click')
    await until(() => w.find('.editor__alert').exists())

    expect(w.get('.editor__alert').text()).toContain('Outra pessoa alterou este perfume')
    expect((field(w, 'Nome').element as HTMLInputElement).value).toBe('Khamrah Edição Nova')

    responses['GET /api/admin/products/prd_1'] = () => adminProduct({ updatedAt: '2026-12-05T11:00:00.000Z' })
    responses['PATCH /api/admin/products/prd_1'] = () => adminProduct({ updatedAt: '2026-12-05T11:01:00.000Z' })
    await button(w, 'Recarregar e manter meu texto').trigger('click')
    await until(() => !w.find('.editor__alert').exists())
    expect((field(w, 'Nome').element as HTMLInputElement).value).toBe('Khamrah Edição Nova')

    await button(w, 'Salvar rascunho').trigger('click')
    await until(() => calls.filter(c => c.path.startsWith('PATCH')).length === 2)
    const second = calls.filter(c => c.path.startsWith('PATCH'))[1]!.body as { expectedUpdatedAt: string, name: string }
    expect(second.expectedUpdatedAt).toBe('2026-12-05T11:00:00.000Z')
    expect(second.name).toBe('Khamrah Edição Nova')
  })

  it('slug_taken aponta o campo do endereço', async () => {
    responses['POST /api/admin/products'] = apiError(409, 'slug_taken', 'Já existe um perfume com este endereço (slug).')
    const w = await open(null)
    await field(w, 'Nome').setValue('Khamrah')
    await button(w, 'Salvar rascunho').trigger('click')
    await until(() => w.find('.field__error').exists())
    expect(w.get('.field__error').text()).toContain('Já existe um perfume')
    expect(field(w, 'Endereço (slug)').attributes('aria-invalid')).toBe('true')
  })

  it('todos os campos têm rótulo associado', async () => {
    const w = await open(adminProduct())
    for (const el of w.findAll('input:not([type="checkbox"]):not([type="range"]), select, textarea')) {
      const id = el.attributes('id')
      expect(id, `campo sem id: ${el.html()}`).toBeTruthy()
      expect(w.find(`label[for="${CSS.escape(id!)}"]`).exists()).toBe(true)
    }
  })

  it('sair com alterações não salvas pede confirmação e não navega', async () => {
    const router = useRouter()
    await router.push('/admin/perfumes/novo')
    const w = await open(adminProduct())
    await field(w, 'Nome').setValue('Mudei')
    const result = await router.push('/conversas')
    expect(isNavigationFailure(result, NavigationFailureType.aborted)).toBe(true)
    await nextTick()
    // happy-dom não implementa showModal: a abertura é lida pela prop do diálogo.
    const confirms = w.findAllComponents(UiConfirm)
    expect(confirms.at(-1)!.props('open')).toBe(true)
    expect(confirms.slice(0, -1).every(c => !c.props('open'))).toBe(true)
    expect(router.currentRoute.value.path).not.toBe('/conversas')
    expect(w.findAll('dialog').some(d => d.text().includes('Continuar editando'))).toBe(true)
  })
})
