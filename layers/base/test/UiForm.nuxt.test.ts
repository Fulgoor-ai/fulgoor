import { afterEach, describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { h } from 'vue'
import UiField from '../app/components/ui/Field.vue'
import UiInput from '../app/components/ui/Input.vue'
import UiSelect from '../app/components/ui/Select.vue'
import UiConfirm from '../app/components/ui/Confirm.vue'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('UiField', () => {
  it('liga rótulo, dica e erro ao controle', async () => {
    const w = await mountSuspended(UiField, {
      props: { label: 'Nome', hint: 'Como na embalagem.', error: 'Informe o nome.' },
      slots: { default: (p: { id: string, describedby?: string, invalid: boolean }) => h('input', { 'id': p.id, 'aria-describedby': p.describedby }) },
    })
    const input = w.get('input')
    expect(w.get('label').attributes('for')).toBe(input.attributes('id'))
    expect(input.attributes('aria-describedby')).toBe(w.get('[role="alert"]').attributes('id'))
    expect(w.get('[role="alert"]').text()).toBe('Informe o nome.')
  })

  it('sem erro, descreve pela dica', async () => {
    const w = await mountSuspended(UiField, {
      props: { label: 'Nome', hint: 'Dica.' },
      slots: { default: (p: { id: string, describedby?: string }) => h('input', { 'id': p.id, 'aria-describedby': p.describedby }) },
    })
    expect(w.get('input').attributes('aria-describedby')).toBe(w.get('.field__hint').attributes('id'))
    expect(w.find('[role="alert"]').exists()).toBe(false)
  })
})

describe('UiInput / UiSelect', () => {
  it('v-model e aria-invalid', async () => {
    const w = await mountSuspended(UiInput, { props: { modelValue: 'a', invalid: true } })
    expect(w.attributes('aria-invalid')).toBe('true')
    await w.setValue('b')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
  })

  it('select emite o valor escolhido', async () => {
    const w = await mountSuspended(UiSelect, { props: { modelValue: 'a', options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }] } })
    await w.setValue('b')
    expect(w.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
  })
})

describe('UiConfirm', () => {
  it('confirmar fecha e emite confirm; cancelar emite cancel', async () => {
    const w = await mountSuspended(UiConfirm, { props: { open: true, title: 'Desativar?', text: 'Explica.' }, attachTo: document.body })
    expect(w.get('dialog').attributes('aria-label')).toBe('Desativar?')
    await w.findAll('button').find(b => b.text() === 'Confirmar')!.trigger('click')
    expect(w.emitted('confirm')).toHaveLength(1)
    expect(w.emitted('update:open')?.at(-1)).toEqual([false])
  })

  it('cancelar emite cancel e fecha', async () => {
    const w = await mountSuspended(UiConfirm, { props: { open: true, title: 'x' }, attachTo: document.body })
    await w.findAll('button').find(b => b.text() === 'Cancelar')!.trigger('click')
    expect(w.emitted('cancel')).toHaveLength(1)
    expect(w.emitted('confirm')).toBeUndefined()
  })
})
