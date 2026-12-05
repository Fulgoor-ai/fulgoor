// Restaura as conversas do aparelho depois da hidratação: o servidor renderiza
// sem elas e o cliente não pode divergir do HTML na primeira pintura.
import { useConversationStore } from '../stores/conversation'

export default defineNuxtPlugin(() => {
  const store = useConversationStore()
  onNuxtReady(() => store.hydrate())
})
