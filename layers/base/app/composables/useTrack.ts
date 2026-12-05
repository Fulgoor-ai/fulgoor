/**
 * Único ponto de envio de eventos da UI para `/api/events` (MIR-114).
 * Corpo: `{ type, at, props }`. Visitante e variante vêm do cookie, nunca do corpo.
 * Falha é silenciosa e nunca bloqueia a navegação.
 *
 * ESQUELETO: os `props` por evento seguem provisórios até o contrato do MIR-113.
 */
export type TrackType = 'delivery_time_shown' | 'recommendation_selected' | 'checkout_started'

export type TrackProps = Record<string, string | number | boolean | null>

const ENDPOINT = '/api/events'

export function useTrack() {
  /** Eventos já enviados nesta instância, para "uma vez por tela e chave". */
  const sent = new Set<string>()

  function send(type: TrackType, props: TrackProps = {}) {
    if (!import.meta.client) return
    try {
      const body = JSON.stringify({ type, at: new Date().toISOString(), props })
      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([body], { type: 'application/json' })
        if (navigator.sendBeacon(ENDPOINT, blob)) return
      }
      void fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {})
    }
    catch {
      // silencioso
    }
  }

  /** Envia no máximo uma vez por `key` (ex.: tela + prazo). */
  function once(key: string, type: TrackType, props?: TrackProps) {
    if (sent.has(key)) return
    sent.add(key)
    send(type, props)
  }

  /**
   * Dispara `once` quando `el` fica visível. Devolve a função de parar.
   * Sem IntersectionObserver, não dispara (melhor perder o evento que mentir).
   */
  function onVisible(el: Element | null | undefined, key: string, type: TrackType, props?: TrackProps) {
    if (!import.meta.client || !el || typeof IntersectionObserver === 'undefined') return () => {}
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        once(key, type, props)
        io.disconnect()
      }
    }, { threshold: 0.5 })
    io.observe(el)
    return () => io.disconnect()
  }

  return { send, once, onVisible }
}
