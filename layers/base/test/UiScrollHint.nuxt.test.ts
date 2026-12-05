import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { UiScrollHint, UiToast } from '#components'

describe('UiScrollHint', () => {
  it('mostra só a seta do lado que tem mais conteúdo', async () => {
    const w = await mountSuspended(UiScrollHint, { props: { moreEnd: true } })
    expect(w.findAll('button')).toHaveLength(1)
    expect(w.find('.hint--end').exists()).toBe(true)
    await w.setProps({ moreStart: true, moreEnd: false })
    expect(w.find('.hint--start').exists()).toBe(true)
    expect(w.find('.hint--end').exists()).toBe(false)
  })

  it('pede a página seguinte ao tocar e some do leitor de tela', async () => {
    const w = await mountSuspended(UiScrollHint, { props: { moreEnd: true } })
    expect(w.find('button').attributes('aria-hidden')).toBe('true')
    await w.find('button').trigger('click')
    expect(w.emitted('page')?.[0]).toEqual([1])
  })

  it('não mostra nada sem mais conteúdo', async () => {
    const w = await mountSuspended(UiScrollHint, { props: {} })
    expect(w.findAll('button')).toHaveLength(0)
  })
})

describe('UiToast', () => {
  it('mostra título, detalhe e destaca a primeira de várias ações', async () => {
    const w = await mountSuspended(UiToast, {
      props: {
        message: 'Adicionado ao kit',
        detail: 'Khamrah · Decant de 5 ml · 1 de 4',
        icon: 'lucide:circle-check',
        actions: [{ label: 'Ver kit', onClick() {} }, { label: 'Desfazer', onClick() {} }],
      },
    })
    expect(w.text()).toContain('Khamrah · Decant de 5 ml · 1 de 4')
    const buttons = w.findAll('button')
    expect(buttons[0]!.classes()).toContain('toast__action--primary')
    expect(buttons[1]!.classes()).not.toContain('toast__action--primary')
  })
})
