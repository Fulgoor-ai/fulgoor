import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AppHeader from './AppHeader.vue'

describe('AppHeader', () => {
  it('expõe o botão de menu com nome acessível', async () => {
    const wrapper = await mountSuspended(AppHeader)
    const menu = wrapper.get('button[aria-label="Abrir menu"]')
    expect(menu.attributes('type')).toBe('button')
  })

  it('logo leva para a home', async () => {
    const wrapper = await mountSuspended(AppHeader)
    expect(wrapper.get('a').attributes('href')).toBe('/')
  })
})
