/**
 * Estado reativo de uma media query.
 *
 * SSR-safe: no servidor e antes da hidratação vale `false` (o HTML do
 * servidor e o primeiro render do cliente batem). Atualiza no `onMounted`
 * e acompanha mudanças até o componente desmontar.
 */
export function useMediaQuery(query: string) {
  const matches = ref(false)
  let mql: MediaQueryList | undefined

  const update = (event: { matches: boolean }) => {
    matches.value = event.matches
  }

  onMounted(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    mql = window.matchMedia(query)
    matches.value = mql.matches
    mql.addEventListener('change', update)
  })

  onBeforeUnmount(() => {
    mql?.removeEventListener('change', update)
  })

  return readonly(matches)
}
