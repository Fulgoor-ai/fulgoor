// Seleção do kit (MIR-66). O kit guarda APRESENTAÇÕES (ex.: decant de 5 ml), não perfumes.
// Só o necessário para exibir e identificar: preço, total e disponibilidade nunca são
// guardados aqui. Quem decide é a cotação do backend, buscada de novo ao abrir o kit.
import { z } from 'zod'
import { productImageSchema } from '#catalog/schemas/product'

export const kitItemSchema = z.object({
  presentationId: z.string().min(1),
  /** Identifica o perfume (um por kit). */
  slug: z.string().min(1),
  brand: z.string().min(1),
  name: z.string().min(1),
  image: productImageSchema.nullable(),
  /** "Por que combina com você": texto da recomendação, se houve. Nunca preço. */
  reason: z.string().min(1).optional(),
})

/** Por que um `add` ou `swap` não aconteceu. */
export const kitRefusalSchema = z.enum([
  'full',
  'duplicate',
  'not_purchasable',
  'unknown_presentation',
  'not_in_kit',
])
