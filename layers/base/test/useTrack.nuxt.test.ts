import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('useTrack', () => {
  const beacon = vi.fn<(url: string, data: Blob) => boolean>()
  const fetchMock = vi.fn()

  beforeEach(() => {
    beacon.mockReset().mockReturnValue(true)
    fetchMock.mockReset().mockResolvedValue({})
    vi.stubGlobal('fetch', fetchMock)
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true, writable: true })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('envia { type, at, props } por sendBeacon', async () => {
    useTrack().send('checkout_started')
    expect(beacon).toHaveBeenCalledTimes(1)
    const [url, blob] = beacon.mock.calls[0]!
    expect(url).toBe('/api/events')
    const body = JSON.parse(await blob.text())
    expect(Object.keys(body).sort()).toEqual(['at', 'props', 'type'])
    expect(body.type).toBe('checkout_started')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('cai para fetch keepalive sem sendBeacon ou se ele recusar', () => {
    beacon.mockReturnValue(false)
    useTrack().send('checkout_started')
    expect(fetchMock).toHaveBeenCalledWith('/api/events', expect.objectContaining({ method: 'POST', keepalive: true }))
  })

  it('falha de rede é silenciosa', async () => {
    beacon.mockImplementation(() => {
      throw new Error('boom')
    })
    fetchMock.mockRejectedValue(new Error('offline'))
    expect(() => useTrack().send('checkout_started')).not.toThrow()
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true, writable: true })
    expect(() => useTrack().send('checkout_started')).not.toThrow()
    await Promise.resolve()
  })

  it('once envia uma vez por chave', () => {
    const t = useTrack()
    t.once('detalhe:3d', 'delivery_time_shown', { days: 3 })
    t.once('detalhe:3d', 'delivery_time_shown', { days: 3 })
    t.once('detalhe:5d', 'delivery_time_shown', { days: 5 })
    expect(beacon).toHaveBeenCalledTimes(2)
  })

  describe('onVisible', () => {
    let cb: (e: Array<{ isIntersecting: boolean }>) => void
    const disconnect = vi.fn()
    beforeEach(() => {
      disconnect.mockReset()
      vi.stubGlobal('IntersectionObserver', class {
        constructor(fn: typeof cb) { cb = fn }
        observe() {}
        disconnect = disconnect
      })
    })

    it('fora da tela não dispara; ao aparecer dispara uma vez', () => {
      useTrack().onVisible(document.createElement('div'), 'k', 'delivery_time_shown')
      cb([{ isIntersecting: false }])
      expect(beacon).not.toHaveBeenCalled()
      cb([{ isIntersecting: true }])
      cb([{ isIntersecting: true }])
      expect(beacon).toHaveBeenCalledTimes(1)
      expect(disconnect).toHaveBeenCalled()
    })
  })
})
