// Restaura o kit do aparelho depois da hidratação: o servidor renderiza o kit vazio
// e o cliente não pode divergir do HTML na primeira pintura.
import { useKitStore } from '../stores/kit'

export default defineNuxtPlugin(() => {
  const store = useKitStore()
  onNuxtReady(() => store.hydrate())
})
