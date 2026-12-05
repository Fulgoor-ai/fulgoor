import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppMenu from './AppMenu.vue'

const mounted: Array<{ unmount: () => void }> = []

async function mountMenu(open = true) {
  const w = await mountSuspended(AppMenu, {
    props: {
      'open': open,
      'onUpdate:open': (value: boolean) => w.setProps({ open: value }),
    },
    attachTo: document.body,
  })
  mounted.push(w)
  return w
}

afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount())
  document.body.innerHTML = ''
  document.body.style.overflow = ''
})

const dialog = () => document.querySelector('[role="dialog"]')
const focusables = () => [...dialog()!.querySelectorAll<HTMLElement>('a[href], button')]

describe('AppMenu', () => {
  it('fechado não renderiza nada', async () => {
    await mountMenu(false)
    expect(dialog()).toBeNull()
  })

  it('aberto é um diálogo modal com os 5 itens do produto', async () => {
    await mountMenu()
    const d = dialog()!
    expect(d.getAttribute('aria-modal')).toBe('true')
    expect(d.getAttribute('aria-label')).toBe('Menu')
    const links = [...d.querySelectorAll('nav a')].map(a => a.textContent?.trim())
    expect(links).toEqual(['Nova conversa', 'Minhas conversas', 'Meu kit', 'Como funciona', 'Ajuda'])
  })

  it('ao abrir, o foco vai para "Fechar menu"', async () => {
    const w = await mountMenu(false)
    await w.setProps({ open: true })
    await nextTick()
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Fechar menu')
  })

  it('prende o foco: Tab no último volta ao primeiro, Shift+Tab no primeiro vai ao último', async () => {
    await mountMenu()
    const items = focusables()
    const first = items[0]!
    const last = items.at(-1)!

    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)

    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(last)
  })

  it('Esc fecha', async () => {
    const w = await mountMenu()
    dialog()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await nextTick()
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
  })

  it('toque fora fecha', async () => {
    const w = await mountMenu()
    document.querySelector<HTMLElement>('[data-testid="menu-backdrop"]')!.click()
    await nextTick()
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
  })

  it('o botão fechar e um link fecham', async () => {
    const w = await mountMenu()
    document.querySelector<HTMLElement>('[aria-label="Fechar menu"]')!.click()
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
    await w.setProps({ open: true })
    await nextTick()
    document.querySelector<HTMLElement>('nav a')!.click()
    expect(w.emitted('update:open')?.length).toBe(2)
  })

  it('ao fechar, o foco volta ao botão que abriu o menu', async () => {
    const trigger = document.createElement('button')
    trigger.textContent = 'Abrir menu'
    document.body.append(trigger)
    trigger.focus()

    const w = await mountMenu(false)
    await w.setProps({ open: true })
    await nextTick()
    expect(document.activeElement).not.toBe(trigger)

    await w.setProps({ open: false })
    await nextTick()
    expect(document.activeElement).toBe(trigger)
  })

  it('o fundo não rola enquanto aberto', async () => {
    const w = await mountMenu(false)
    expect(document.body.style.overflow).toBe('')
    await w.setProps({ open: true })
    expect(document.body.style.overflow).toBe('hidden')
    await w.setProps({ open: false })
    expect(document.body.style.overflow).toBe('')
  })

  it('desmontar com o menu aberto devolve a rolagem', async () => {
    const w = await mountMenu(false)
    await w.setProps({ open: true })
    w.unmount()
    mounted.length = 0
    expect(document.body.style.overflow).toBe('')
  })
})
