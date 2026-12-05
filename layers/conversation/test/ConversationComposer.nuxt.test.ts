import { afterEach, describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick } from 'vue'
import Composer from '../app/components/Composer.vue'

// Simula a faixa: `true` = toque/tela estreita (mobile), `false` = desktop.
function viewport(mobile: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(query => ({
    matches: mobile,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

async function mount(props: Record<string, unknown> = {}, mobile = false) {
  viewport(mobile)
  const w = await mountSuspended(Composer, { props: { 'modelValue': '', 'onUpdate:modelValue': (v: string) => w.setProps({ modelValue: v }), ...props } })
  await nextTick()
  return w
}

describe('ConversationComposer', () => {
  afterEach(() => vi.restoreAllMocks())

  it('desktop: Enter envia o texto sem espaços nas pontas', async () => {
    const w = await mount({ modelValue: '  algo fresco  ' })
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')).toEqual([['algo fresco']])
  })

  it('desktop: Shift+Enter não envia', async () => {
    const w = await mount({ modelValue: 'algo fresco' })
    await w.get('textarea').trigger('keydown', { key: 'Enter', shiftKey: true })
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('mobile: Enter não envia, só o botão', async () => {
    const w = await mount({ modelValue: 'algo fresco' }, true)
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')).toBeUndefined()

    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toEqual([['algo fresco']])
  })

  it('texto só com espaços não envia e o botão fica desabilitado', async () => {
    const w = await mount({ modelValue: '   \n ' })
    expect(w.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('não apaga o texto ao enviar (o pai decide quando limpar)', async () => {
    const w = await mount({ modelValue: 'quero algo doce' })
    await w.get('form').trigger('submit')
    expect((w.get('textarea').element as HTMLTextAreaElement).value).toBe('quero algo doce')
  })

  it('sending: bloqueia envio duplo', async () => {
    const w = await mount({ modelValue: 'algo fresco', state: 'sending' })
    const send = w.get('button[type="submit"]')
    expect(send.attributes('disabled')).toBeDefined()
    expect(send.attributes('aria-busy')).toBe('true')
    await w.get('textarea').trigger('keydown', { key: 'Enter' })
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('streaming: botão vira "Parar" e emite stop', async () => {
    const w = await mount({ modelValue: '', state: 'streaming' })
    expect(w.find('button[type="submit"]').exists()).toBe(false)
    const stop = w.get('button[aria-label="Parar resposta"]')
    expect(stop.text()).toContain('Parar')
    await stop.trigger('click')
    expect(w.emitted('stop')).toHaveLength(1)
  })

  it('streaming: Esc emite stop; fora do streaming, Esc não faz nada', async () => {
    const streaming = await mount({ state: 'streaming' })
    await streaming.get('textarea').trigger('keydown', { key: 'Escape' })
    expect(streaming.emitted('stop')).toHaveLength(1)

    const idle = await mount()
    await idle.get('textarea').trigger('keydown', { key: 'Escape' })
    expect(idle.emitted('stop')).toBeUndefined()
  })

  it('Enter de composição (IME/acento) não envia', async () => {
    const w = await mount({ modelValue: 'café' })
    await w.get('textarea').trigger('keydown', { key: 'Enter', isComposing: true })
    expect(w.emitted('submit')).toBeUndefined()
  })

  it('placeholder alterna entre exemplos a cada envio', async () => {
    const w = await mount({ modelValue: 'oi', placeholders: ['A', 'B', 'C'] })
    const ta = () => w.get('textarea').attributes('placeholder')
    expect(ta()).toBe('A')
    await w.get('form').trigger('submit')
    expect(ta()).toBe('B')
    await w.get('form').trigger('submit')
    await w.get('form').trigger('submit')
    expect(ta()).toBe('A')
  })

  it('acessibilidade e atributos de teclado do textarea', async () => {
    const w = await mount()
    const ta = w.get('textarea')
    expect(ta.attributes('aria-label')).toBe('Mensagem para o Fulgoor')
    expect(ta.attributes('autocomplete')).toBe('off')
    expect(ta.attributes('enterkeyhint')).toBe('send')
    expect(w.get('button[type="submit"]').attributes('aria-label')).toBe('Enviar mensagem')
  })

  it('v-model: digitar atualiza o modelo', async () => {
    const w = await mount()
    await w.get('textarea').setValue('perfume para o verão')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['perfume para o verão'])
  })
})
