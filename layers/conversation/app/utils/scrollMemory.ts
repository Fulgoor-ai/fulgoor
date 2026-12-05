// Lembra a rolagem de cada conversa para devolvê-la ao voltar (sessionStorage; cai para memória).
const KEY = 'fulgoor:scroll'
const memory = new Map<string, number>()

function read(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Record<string, number>
  }
  catch {
    return Object.fromEntries(memory)
  }
}

export function saveScroll(id: string, top: number): void {
  memory.set(id, top)
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...read(), [id]: top }))
  }
  catch {
    // sem sessionStorage: fica só em memória
  }
}

export function loadScroll(id: string): number | null {
  const value = read()[id] ?? memory.get(id)
  return typeof value === 'number' ? value : null
}

export function forgetScroll(id: string): void {
  memory.delete(id)
  try {
    const { [id]: _, ...rest } = read()
    sessionStorage.setItem(KEY, JSON.stringify(rest))
  }
  catch {
    // ignora
  }
}
