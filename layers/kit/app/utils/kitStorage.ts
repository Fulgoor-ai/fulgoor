// Persistência da seleção do kit no aparelho (localStorage), com versão do formato.
// Dado inválido ou de versão antiga é descartado sem quebrar a página.
import { z } from 'zod'
import { kitItemSchema } from '#kit/schemas/kit'
import type { KitItem } from '#kit/types/kit'

export const KIT_STORAGE_KEY = 'fulgoor:kit'
export const KIT_STORAGE_VERSION = 1

const envelopeSchema = z.object({
  version: z.literal(KIT_STORAGE_VERSION),
  items: z.array(z.unknown()),
})

function storage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  }
  catch {
    return null // modo privado de alguns navegadores lança no acesso
  }
}

export function loadKit(): KitItem[] {
  const store = storage()
  const raw = store?.getItem(KIT_STORAGE_KEY)
  if (!raw) return []

  let json: unknown
  try {
    json = JSON.parse(raw)
  }
  catch {
    store?.removeItem(KIT_STORAGE_KEY)
    return []
  }

  const envelope = envelopeSchema.safeParse(json)
  if (!envelope.success) {
    store?.removeItem(KIT_STORAGE_KEY)
    return []
  }

  // `parse` do item remove campos extras (ex.: preço de uma versão antiga do código).
  return envelope.data.items.flatMap((item) => {
    const parsed = kitItemSchema.safeParse(item)
    return parsed.success ? [parsed.data] : []
  })
}

export function saveKit(items: readonly KitItem[]): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(KIT_STORAGE_KEY, JSON.stringify({ version: KIT_STORAGE_VERSION, items }))
  }
  catch {
    // Cota cheia: o kit segue em memória.
  }
}
