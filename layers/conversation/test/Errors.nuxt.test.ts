import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { Message } from '#conversation/types/message'
import Composer from '../app/components/Composer.vue'
import MessageView from '../app/components/Message.vue'
import OfflineNotice from '../app/components/OfflineNotice.vue'
import TypingIndicator from '../app/components/TypingIndicator.vue'

const at = '2026-12-05T10:00:00.000Z'

afterEach(() => {
  vi.useRealTimers()
  document.body.innerHTML = ''
})

describe('resposta lenta', () => {
  it('aos 10 s em pending mostra "Ainda pensando…" e oferece parar', async () => {
    vi.useFakeTimers()
    const w = await mountSuspended(TypingIndicator)
    expect(w.text()).not.toContain('Ainda pensando')
    expect(w.find('button').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(9_900)
    expect(w.find('button').exists()).toBe(false)

    await vi.advanceTimersByTimeAsync(200)
    expect(w.text()).toContain('Ainda pensando…')
    await w.get('button').trigger('click')
    expect(w.emitted('stop')).toHaveLength(1)
  })
})

describe('erros na mensagem', () => {
  const error = { code: 'provider_timeout', message: 'A resposta demorou demais.', retryable: true } as const

  it('resposta interrompida com parte recebida mantém o texto e oferece "Continuar"', async () => {
    const message: Message = {
      id: 'a1', role: 'assistant', status: 'error', createdAt: at, error,
      parts: [{ type: 'text', text: 'Para o trabalho, eu iria de' }],
    }
    const w = await mountSuspended(MessageView, { props: { message } })
    await flushPromises()
    expect(w.text()).toContain('Para o trabalho, eu iria de')
    const alert = w.get('[role="alert"]')
    expect(alert.text()).toContain('A resposta demorou demais.')
    const button = w.get('button.message__retry')
    expect(button.text()).toBe('Continuar')
    await button.trigger('click')
    expect(w.emitted('continue')).toEqual([['a1']])
    expect(w.emitted('retry')).toBeUndefined()
  })

  it('falha no envio mantém o texto da pessoa e oferece "Tentar de novo"', async () => {
    const message: Message = {
      id: 'u1', role: 'user', status: 'error', createdAt: at, error,
      parts: [{ type: 'text', text: 'algo fresco para o trabalho' }],
    }
    const w = await mountSuspended(MessageView, { props: { message } })
    await flushPromises()
    expect(w.text()).toContain('algo fresco para o trabalho')
    expect(w.get('button.message__retry').text()).toBe('Tentar de novo')
  })
})

describe('sem conexão', () => {
  it('o aviso é anunciado por aria-live', async () => {
    const w = await mountSuspended(OfflineNotice)
    const status = w.get('[role="status"]')
    expect(status.attributes('aria-live')).toBe('polite')
    expect(status.text()).toContain('Sem conexão')
  })

  it('composer desabilitado não envia e preserva o texto', async () => {
    const w = await mountSuspended(Composer, { props: { disabled: true, modelValue: 'oi' } })
    expect(w.get('button[type="submit"]').attributes('disabled')).toBeDefined()
    await w.get('form').trigger('submit')
    expect(w.emitted('submit')).toBeUndefined()
    expect((w.get('textarea').element as HTMLTextAreaElement).value).toBe('oi')
  })
})
