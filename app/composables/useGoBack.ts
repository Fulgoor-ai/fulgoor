// Voltar: usa o histórico quando existe; sem histórico (link aberto direto), vai para a home.
export function useGoBack() {
  const router = useRouter()
  return () => {
    if (window.history.state?.back) router.back()
    else router.push('/')
  }
}
