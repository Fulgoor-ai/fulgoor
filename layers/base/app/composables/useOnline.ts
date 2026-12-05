/** Estado da conexão do aparelho. No servidor assume online. Reage a `online`/`offline`. */
export function useOnline() {
  const online = ref(true)

  onMounted(() => {
    online.value = navigator.onLine
    const on = () => (online.value = true)
    const off = () => (online.value = false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    onBeforeUnmount(() => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    })
  })

  return online
}
