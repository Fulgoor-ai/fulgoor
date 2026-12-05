/**
 * Diz se há mais conteúdo além das bordas de um contêiner que rola na horizontal.
 * Use com a classe global `.scroll-edges` (esmaece a borda) e `<UiScrollHint>` (seta).
 */
export function useScrollEdges(el: Ref<HTMLElement | null>) {
  const atStart = ref(true)
  const atEnd = ref(true)

  function measure() {
    const node = el.value
    if (!node) return
    const max = node.scrollWidth - node.clientWidth
    atStart.value = node.scrollLeft <= 1
    atEnd.value = max <= 1 || node.scrollLeft >= max - 1
  }

  function scrollPage(direction: 1 | -1) {
    el.value?.scrollBy({ left: direction * el.value.clientWidth * 0.8, behavior: 'smooth' })
  }

  onMounted(() => {
    const node = el.value
    if (!node) return
    measure()
    node.addEventListener('scroll', measure, { passive: true })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(node)
    // Conteúdo que chega depois (streaming, imagens) também muda a largura.
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(measure)
    mo?.observe(node, { childList: true, subtree: true })
    onBeforeUnmount(() => {
      node.removeEventListener('scroll', measure)
      ro?.disconnect()
      mo?.disconnect()
    })
  })

  return {
    moreStart: computed(() => !atStart.value),
    moreEnd: computed(() => !atEnd.value),
    scrollPage,
  }
}
