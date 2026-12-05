// Liga uma tela a uma conversa. Ao sair da tela (escopo destruído), a resposta
// que estiver chegando é cancelada.
import { computed, onScopeDispose, toValue, type MaybeRefOrGetter } from 'vue'
import { type SendOptions, useConversationStore } from '../stores/conversation'

export function useConversation(id: MaybeRefOrGetter<string>) {
  const store = useConversationStore()

  const conversation = computed(() => store.get(toValue(id)))
  const messages = computed(() => conversation.value?.messages ?? [])
  const isBusy = computed(() => store.isBusy(toValue(id)))

  onScopeDispose(() => store.stop(toValue(id)))

  return {
    conversation,
    messages,
    isBusy,
    send: (text: string, options?: SendOptions) => store.send(toValue(id), text, options),
    stop: () => store.stop(toValue(id)),
    resume: (messageId: string, options?: SendOptions) => store.resume(toValue(id), messageId, options),
    retry: (messageId: string, options?: SendOptions) => store.retry(toValue(id), messageId, options),
  }
}
