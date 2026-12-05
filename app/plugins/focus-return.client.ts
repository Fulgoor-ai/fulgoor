// Liga o retorno de foco à navegação: ao abrir o detalhe a partir de uma tela e voltar,
// o foco volta ao elemento que abriu.
import { restoreOpener, rememberOpener } from '../utils/focusReturn'

export default defineNuxtPlugin((nuxtApp) => {
  const router = useRouter()
  router.beforeEach((to, from) => {
    if (to.fullPath !== from.fullPath) rememberOpener(from.fullPath)
  })
  nuxtApp.hook('page:finish', () => restoreOpener(router.currentRoute.value.fullPath))
})
