import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { Component } from 'vue'
import type { Message, MessagePart } from '#conversation/types/message'
import { partRegistry } from '../app/components/parts/registry'
import Thread from '../app/components/Thread.vue'

const at = '2026-12-05T10:00:00.000Z'
const text = (id: string, role: Message['role'], body: string, status: Message['status'] = 'complete'): Message =>
  ({ id, role, status, createdAt: at, parts: body ? [{ type: 'text', text: body }] : [] })

const mounted: Array<{ unmount: () => void }> = []
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount())
  document.body.innerHTML = ''
})

async function mountThread(messages: Message[]) {
  const w = await mountSuspended(Thread, { props: { messages }, attachTo: document.body })
  mounted.push(w)
  await flushPromises()
  return w
}

/** happy-dom não faz layout: simulamos a geometria da rolagem. */
function fakeGeometry(el: HTMLElement, { scrollHeight, clientHeight, scrollTop }: { scrollHeight: number, clientHeight: number, scrollTop: number }) {
  Object.defineProperty(el, 'scrollHeight', { configurable: true, get: () => scrollHeight })
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => clientHeight })
  el.scrollTop = scrollTop
}

describe('registro de partes', () => {
  it('tem um componente para cada tipo de MessagePart', () => {
    const types: MessagePart['type'][] = ['text', 'product-carousel', 'product-comparison', 'suggestions', 'mood-picker']
    for (const type of types) expect(partRegistry[type]).toBeTruthy()
  })

  it('tipo novo em MessagePart sem entrada no registro falha no typecheck', () => {
    // @ts-expect-error `futuro` não é um tipo de parte: o registro exige exatamente os tipos do contrato
    const bad: Record<MessagePart['type'], Component> = { ...partRegistry, futuro: partRegistry.text }
    expect(bad).toBeTruthy()
  })
})

describe('ConversationThread', () => {
  it('é um log acessível, com autor oculto em cada mensagem', async () => {
    const w = await mountThread([text('1', 'user', 'oi'), text('2', 'assistant', 'olá!')])
    const log = w.get('[role="log"]')
    expect(log.attributes('aria-live')).toBe('polite')
    expect(w.findAll('article h2').map(h => h.text())).toEqual(['Você disse', 'Fulgoor'])
    expect(w.text()).toContain('olá!')
  })

  it('pendente: mostra "Fulgoor está respondendo…" e marca o log como ocupado', async () => {
    const w = await mountThread([text('1', 'user', 'oi'), text('2', 'assistant', '', 'pending')])
    expect(w.get('[role="status"]').text()).toBe('Fulgoor está respondendo…')
    expect(w.get('[role="log"]').attributes('aria-busy')).toBe('true')
  })

  it('só libera o anúncio quando a resposta completa (aria-busy sai uma vez)', async () => {
    const messages = [text('1', 'user', 'oi'), text('2', 'assistant', 'Olá', 'streaming')]
    const w = await mountThread(messages)
    const log = w.get('[role="log"]')
    expect(log.attributes('aria-busy')).toBe('true')

    await w.setProps({ messages: [messages[0]!, text('2', 'assistant', 'Olá, tudo bem?', 'streaming')] })
    expect(log.attributes('aria-busy')).toBe('true')

    await w.setProps({ messages: [messages[0]!, text('2', 'assistant', 'Olá, tudo bem?', 'complete')] })
    expect(log.attributes('aria-busy')).toBeUndefined()
    expect(w.findAll('[role="log"]')).toHaveLength(1)
    expect(w.find('[role="status"]').exists()).toBe(false)
  })

  it('parte de tipo desconhecido não quebra a thread', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const unknown = { id: '2', role: 'assistant', status: 'complete', createdAt: at, parts: [{ type: 'hologram', url: 'x' }, { type: 'text', text: 'segue' }] } as unknown as Message
    const w = await mountThread([text('1', 'user', 'oi'), unknown])
    expect(w.text()).toContain('segue')
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('stubs das partes ricas não renderizam nada', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const rich: Message = {
      id: '2', role: 'assistant', status: 'complete', createdAt: at,
      parts: [{ type: 'suggestions', items: [{ id: 's', label: 'Mais doce' }] }],
    }
    const w = await mountThread([rich])
    expect(w.text()).not.toContain('Mais doce')
    warn.mockRestore()
  })

  it('erro com retry: mostra "Tentar de novo" e emite a mensagem', async () => {
    const failed: Message = { ...text('1', 'user', 'oi', 'error'), error: { code: 'network', message: 'Sem conexão.', retryable: true } }
    const w = await mountThread([failed])
    expect(w.get('[role="alert"]').text()).toContain('Sem conexão.')
    await w.get('button.message__retry').trigger('click')
    expect(w.emitted('retry')).toEqual([['1']])
  })

  describe('rolagem', () => {
    const scroller = (w: Awaited<ReturnType<typeof mountThread>>) => w.get('[role="log"]').element as HTMLElement

    it('com a pessoa no fim, acompanha a resposta', async () => {
      const w = await mountThread([text('1', 'user', 'oi'), text('2', 'assistant', 'a', 'streaming')])
      const el = scroller(w)
      fakeGeometry(el, { scrollHeight: 1000, clientHeight: 400, scrollTop: 560 }) // 40px do fim
      await el.dispatchEvent(new Event('scroll'))

      await w.setProps({ messages: [text('1', 'user', 'oi'), text('2', 'assistant', 'ab', 'streaming')] })
      await flushPromises()
      expect(el.scrollTop).toBe(1000)
      expect(w.find('.new-messages').exists()).toBe(false)
    })

    it('rolada para cima, não puxa e mostra "Novas mensagens"; tocar leva ao fim', async () => {
      const w = await mountThread([text('1', 'user', 'oi'), text('2', 'assistant', 'a', 'streaming')])
      const el = scroller(w)
      fakeGeometry(el, { scrollHeight: 1000, clientHeight: 400, scrollTop: 100 }) // longe do fim
      await el.dispatchEvent(new Event('scroll'))

      await w.setProps({ messages: [text('1', 'user', 'oi'), text('2', 'assistant', 'ab', 'streaming')] })
      await flushPromises()
      expect(el.scrollTop).toBe(100)
      const button = w.get('.new-messages')
      expect(button.text()).toContain('Novas mensagens')

      await button.trigger('click')
      expect(el.scrollTop).toBe(1000)
      expect(w.find('.new-messages').exists()).toBe(false)
    })

    it('ao chegar um carrossel, alinha o início da resposta ao topo, não o fim', async () => {
      const user = text('1', 'user', 'oi')
      const w = await mountThread([user, text('2', 'assistant', 'Separei algumas', 'streaming')])
      const el = scroller(w)
      fakeGeometry(el, { scrollHeight: 2000, clientHeight: 400, scrollTop: 1600 }) // no fim
      await el.dispatchEvent(new Event('scroll'))
      // topo do scroller em 0; a resposta começa 300px abaixo do topo visível
      el.getBoundingClientRect = () => ({ top: 0 }) as DOMRect
      const target = w.get('[data-message-id="2"]').element as HTMLElement
      target.getBoundingClientRect = () => ({ top: 300 }) as DOMRect

      const carousel: Message = {
        ...text('2', 'assistant', 'Separei algumas', 'complete'),
        parts: [{ type: 'text', text: 'Separei algumas' }, { type: 'suggestions', items: [{ id: 's', label: 'Mais doce' }] }, { type: 'product-carousel', products: [] as never }],
      }
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      await w.setProps({ messages: [user, carousel] })
      await flushPromises()
      expect(el.scrollTop).toBe(1900) // 1600 + 300: início da resposta no topo
      expect(w.find('.new-messages').exists()).toBe(false)
    })

    it('ao enviar, sempre rola para o fim, mesmo rolada para cima', async () => {
      const w = await mountThread([text('1', 'user', 'oi'), text('2', 'assistant', 'olá')])
      const el = scroller(w)
      fakeGeometry(el, { scrollHeight: 1000, clientHeight: 400, scrollTop: 0 })
      await el.dispatchEvent(new Event('scroll'))

      await w.setProps({ messages: [text('1', 'user', 'oi'), text('2', 'assistant', 'olá'), text('3', 'user', 'mais doce')] })
      await flushPromises()
      expect(el.scrollTop).toBe(1000)
    })
  })
})

describe('thread longa', () => {
  const many = (n: number): Message[] =>
    Array.from({ length: n }, (_, i) => text(`m${i}`, i % 2 ? 'assistant' : 'user', `mensagem ${i}`))

  it('com 60 mensagens, os turnos antigos ficam recolhidos e dá para mostrar', async () => {
    const w = await mountThread(many(60))
    expect(w.findAll('article')).toHaveLength(50)
    expect(w.text()).not.toContain('mensagem 0 ')
    const older = w.get('button.thread__older')
    expect(older.text()).toBe('Mostrar 10 mensagens anteriores')

    await older.trigger('click')
    await flushPromises()
    expect(w.findAll('article')).toHaveLength(60)
    expect(w.find('button.thread__older').exists()).toBe(false)
  })

  it('até 50 mensagens não recolhe nada', async () => {
    const w = await mountThread(many(50))
    expect(w.findAll('article')).toHaveLength(50)
    expect(w.find('button.thread__older').exists()).toBe(false)
  })
})
