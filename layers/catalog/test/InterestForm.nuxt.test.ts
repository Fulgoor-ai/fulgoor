import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { readBody } from 'h3'
import InterestForm from '../app/components/InterestForm.vue'

const bodies: unknown[] = []
let failing = false

registerEndpoint('/api/catalog/presentations/pre_ameer_decant_5/interest', {
  method: 'POST',
  handler: async (event) => {
    if (failing) throw createError({ statusCode: 503, statusMessage: 'x' })
    bodies.push(await readBody(event))
    return { ok: true }
  },
})

beforeEach(() => {
  bodies.length = 0
  failing = false
})
afterEach(() => {
  document.body.innerHTML = ''
})

const until = async (check: () => boolean, timeoutMs = 3000) => {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > timeoutMs) throw new Error('timeout esperando condição')
    await new Promise(r => setTimeout(r, 5))
  }
}

const mount = () => mountSuspended(InterestForm, { props: { presentationId: 'pre_ameer_decant_5', presentationLabel: 'Decant de 5 ml' } })

describe('CatalogInterestForm', () => {
  it('o consentimento começa desmarcado e avisa que não há cobrança', async () => {
    const w = await mount()
    expect((w.get('input[type="checkbox"]').element as HTMLInputElement).checked).toBe(false)
    expect(w.text()).toContain('Não há cobrança')
  })

  it('sem consentimento não envia', async () => {
    const w = await mount()
    await w.get('input[type="text"]').setValue('ana@exemplo.com')
    await w.get('form').trigger('submit')
    await flushPromises()
    expect(bodies).toHaveLength(0)
    expect(w.get('[role="alert"]').text()).toContain('aceitar o contato')
  })

  it('sucesso: envia contato + consentimento e confirma', async () => {
    const w = await mount()
    await w.get('input[type="text"]').setValue('ana@exemplo.com')
    await w.get('input[type="checkbox"]').setValue(true)
    await w.get('form').trigger('submit')
    await until(() => w.text().includes('Pronto!'))
    expect(bodies).toEqual([{ contact: 'ana@exemplo.com', consent: true }])
    expect(w.text()).toContain('Pronto! Avisamos quando o lote fechar.')
  })

  it('erro mantém o que foi digitado', async () => {
    failing = true
    const w = await mount()
    await w.get('input[type="text"]').setValue('11999990000')
    await w.get('input[type="checkbox"]').setValue(true)
    await w.get('form').trigger('submit')
    await until(() => w.find('[role="alert"]').exists())
    expect(w.get('[role="alert"]').text()).toContain('Seus dados continuam aqui')
    expect((w.get('input[type="text"]').element as HTMLInputElement).value).toBe('11999990000')
    expect((w.get('input[type="checkbox"]').element as HTMLInputElement).checked).toBe(true)
  })
})
