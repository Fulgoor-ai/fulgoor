import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody, setResponseStatus } from 'h3'
import Panel from './AdminStockPanel.vue'

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 5))
  }
}

// API simulada do teste. O saldo é decidido AQUI (servidor); a UI só mostra.
let balance = 0
let lotFactor = 1
let history: unknown[] = []
const posted: Array<{ path: string, body: Record<string, unknown> }> = []

registerEndpoint('/api/admin/products/prd_1', () => ({
  id: 'prd_1',
  presentations: [{
    id: 'pre_1', kind: 'decant', volumeMl: 5, priceCents: 3900, dispatchDays: 1, interestLotMinimum: null,
    stockQuantity: balance,
    availability: balance > 0 ? { state: 'ready', dispatchDays: 1, lowStock: balance < 3 } : { state: 'unavailable' },
  }],
}))
registerEndpoint('/api/admin/presentations/pre_1/stock-history', () => ({ items: history }))
registerEndpoint('/api/admin/presentations/pre_1/lots', {
  method: 'POST',
  handler: async (event) => {
    const body = await readBody(event)
    posted.push({ path: 'lots', body })
    balance += body.quantity * lotFactor
    history = [{ type: 'lot', id: `lot_${history.length}`, presentationId: 'pre_1', ...body }, ...history]
    setResponseStatus(event, 201)
    return {}
  },
})
registerEndpoint('/api/admin/presentations/pre_1/adjustments', {
  method: 'POST',
  handler: async (event) => {
    const body = await readBody(event)
    posted.push({ path: 'adjustments', body })
    if (balance + body.delta < 0) {
      setResponseStatus(event, 409)
      return { code: 'insufficient_stock', message: 'O ajuste deixaria o estoque negativo.' }
    }
    balance += body.delta
    history = [{ type: 'adjustment', id: `adj_${history.length}`, presentationId: 'pre_1', author: 'operador', createdAt: '2026-12-05T12:00:00.000Z', ...body }, ...history]
    setResponseStatus(event, 201)
    return {}
  },
})

beforeEach(() => {
  balance = 0
  lotFactor = 1
  history = []
  posted.length = 0
})
afterEach(() => {
  document.body.innerHTML = ''
})

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => mounted.splice(0).forEach(w => w.unmount()))

async function open() {
  const w = await mountSuspended(Panel, { props: { productId: 'prd_1', presentationId: 'pre_1', label: 'Decant 5 ml' }, attachTo: document.body })
  mounted.push(w)
  return w
}
type W = Awaited<ReturnType<typeof open>>
const button = (w: W, text: string) => w.findAll('button').find(b => b.text() === text)!
const field = (w: W, label: string) => {
  const l = w.findAll('label').find(x => x.text() === label)
  if (!l) throw new Error(`rótulo não encontrado: ${label}`)
  return w.get(`#${CSS.escape(l.attributes('for')!)}`)
}
const balanceOf = (w: W) => w.get('[data-testid="balance"]').text()

describe('AdminStockPanel', () => {
  it('mostra disponibilidade e saldo vindos da API', async () => {
    balance = 7
    const w = await open()
    expect(balanceOf(w)).toBe('7')
    expect(w.text()).toContain('Pronta entrega')
  })

  it('receber lote: confirma antes de gravar, envia o custo "12,50" como 1250 e atualiza saldo e histórico', async () => {
    const w = await open()
    expect(balanceOf(w)).toBe('0')
    await button(w, 'Receber lote').trigger('click')
    await field(w, 'Quantidade recebida').setValue('10')
    await field(w, 'Custo unitário (R$)').setValue('12,50')
    await w.get('form').trigger('submit')

    const dialog = w.findAll('dialog').find(d => d.text().includes('Gravar este lote?'))!
    expect(dialog.text()).toContain('não pode ser editado')
    expect(posted).toHaveLength(0)

    await dialog.findAll('button').find(b => b.text() === 'Gravar lote')!.trigger('click')
    await until(() => posted.length === 1)
    expect(posted[0]!.body).toMatchObject({ quantity: 10, unitCostCents: 1250 })

    await until(() => balanceOf(w) === '10')
    await until(() => w.find('.stock__entry').exists())
    expect(w.get('.stock__entry').text()).toContain('Lote recebido')
    expect(w.get('.stock__entry').text()).toContain('12,50')
  })

  it('o saldo exibido é o da resposta, não uma soma do cliente', async () => {
    lotFactor = 3 // o servidor decide; a UI não calcula
    const w = await open()
    await button(w, 'Receber lote').trigger('click')
    await field(w, 'Quantidade recebida').setValue('2')
    await field(w, 'Custo unitário (R$)').setValue('5')
    await w.get('form').trigger('submit')
    await w.findAll('dialog').find(d => d.text().includes('Gravar este lote?'))!.findAll('button').find(b => b.text() === 'Gravar lote')!.trigger('click')
    await until(() => balanceOf(w) === '6')
  })

  it('ajuste sem motivo não envia', async () => {
    balance = 5
    const w = await open()
    await button(w, 'Ajustar estoque').trigger('click')
    await field(w, 'Ajuste (use − para tirar)').setValue('-1')
    await w.get('form').trigger('submit')
    expect(posted).toHaveLength(0)
    expect(w.get('.field__error').text()).toBe('Informe o motivo.')
  })

  it('ajuste com motivo e observação: registra no histórico e atualiza o saldo', async () => {
    balance = 5
    const w = await open()
    await button(w, 'Ajustar estoque').trigger('click')
    await field(w, 'Ajuste (use − para tirar)').setValue('-2')
    await field(w, 'Motivo').setValue('Avaria')
    await field(w, 'Observação').setValue('caiu no envase')
    await w.get('form').trigger('submit')
    await until(() => balanceOf(w) === '3')
    expect(posted[0]!.body).toEqual({ delta: -2, reason: 'Avaria: caiu no envase' })
    expect(w.get('.stock__entry').text()).toContain('Avaria: caiu no envase')
  })

  it('insufficient_stock: mostra o erro e o saldo atual e mantém o formulário preenchido', async () => {
    balance = 2
    const w = await open()
    await button(w, 'Ajustar estoque').trigger('click')
    await field(w, 'Ajuste (use − para tirar)').setValue('-9')
    await field(w, 'Motivo').setValue('Contagem')
    await w.get('form').trigger('submit')
    await until(() => w.find('.stock__error').exists())

    expect(w.get('.stock__error').text()).toContain('deixaria o estoque negativo')
    expect(w.get('.stock__error').text()).toContain('Saldo atual: 2')
    expect((field(w, 'Ajuste (use − para tirar)').element as HTMLInputElement).value).toBe('-9')
    expect((field(w, 'Motivo').element as HTMLSelectElement).value).toBe('Contagem')
    expect(balanceOf(w)).toBe('2')
  })
})
