// Ações que uma parte da mensagem pode disparar na conversa (ex.: tocar numa sensação
// envia o texto). A página da conversa fornece; fora dela, a parte só emite eventos.
import { inject, provide, type InjectionKey } from 'vue'

export interface PartActions {
  /** Envia um texto como mensagem da pessoa. */
  send: (text: string) => void
}

const key: InjectionKey<Partial<PartActions>> = Symbol('conversation-part-actions')

export const providePartActions = (actions: PartActions) => provide(key, actions)
export const usePartActions = (): Partial<PartActions> => inject(key, {})
