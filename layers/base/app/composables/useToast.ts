// Avisos curtos (MIR-76). Não conhece nenhum domínio: recebe texto e ações.
export interface ToastAction {
  label: string
  onClick: () => void
}

export interface ToastItem {
  id: number
  message: string
  detail?: string
  icon?: `lucide:${string}`
  actions: ToastAction[]
}

export interface ToastOptions {
  message: string
  /** Segunda linha, mais discreta (ex.: o que foi afetado). */
  detail?: string
  /** Ícone Lucide à esquerda (ex.: `lucide:circle-check`). */
  icon?: `lucide:${string}`
  actions?: ToastAction[]
  /** Quanto tempo fica na tela, em ms. Com ação fica mais, para dar tempo de ler e tocar. */
  duration?: number
}

const DEFAULT_MS = 4000
const WITH_ACTIONS_MS = 7000

let nextId = 1
const timers = new Map<number, ReturnType<typeof setTimeout>>()

export function useToast() {
  const toasts = useState<ToastItem[]>('ui-toasts', () => [])

  function dismiss(id: number) {
    clearTimeout(timers.get(id))
    timers.delete(id)
    toasts.value = toasts.value.filter(t => t.id !== id)
  }

  function show({ message, detail, icon, actions = [], duration }: ToastOptions): number {
    const id = nextId++
    toasts.value = [...toasts.value, { id, message, detail, icon, actions }]
    if (import.meta.client) {
      timers.set(id, setTimeout(() => dismiss(id), duration ?? (actions.length ? WITH_ACTIONS_MS : DEFAULT_MS)))
    }
    return id
  }

  return { toasts, show, dismiss }
}
