// Textos da UI em português para os valores do contrato (MIR-67). Sem inglês na tela.
import type { Accord, Availability, Occasion } from '#catalog/types/product'

export const accordLabels: Record<Accord, string> = {
  warm: 'Quente',
  fresh: 'Fresco',
  sweet: 'Doce',
  woody: 'Amadeirado',
  spicy: 'Especiado',
  floral: 'Floral',
  citrus: 'Cítrico',
  oud: 'Oud',
  amber: 'Âmbar',
  gourmand: 'Gourmand',
  aquatic: 'Aquático',
  leather: 'Couro',
  smoky: 'Defumado',
  musky: 'Almiscarado',
}

export const accordIcons: Record<Accord, `lucide:${string}`> = {
  warm: 'lucide:flame',
  fresh: 'lucide:wind',
  sweet: 'lucide:candy',
  woody: 'lucide:trees',
  spicy: 'lucide:pepper',
  floral: 'lucide:flower-2',
  citrus: 'lucide:citrus',
  oud: 'lucide:tree-pine',
  amber: 'lucide:gem',
  gourmand: 'lucide:cookie',
  aquatic: 'lucide:waves',
  leather: 'lucide:briefcase',
  smoky: 'lucide:cloud',
  musky: 'lucide:feather',
}

export const occasionLabels: Record<Occasion, string> = {
  day: 'Dia a dia',
  night: 'Noite',
  work: 'Trabalho',
  date: 'Encontro',
  gym: 'Academia',
  special: 'Ocasião especial',
  summer: 'Verão',
  winter: 'Inverno',
}

export const occasionIcons: Record<Occasion, `lucide:${string}`> = {
  day: 'lucide:sun',
  night: 'lucide:moon',
  work: 'lucide:briefcase',
  date: 'lucide:heart',
  gym: 'lucide:dumbbell',
  special: 'lucide:sparkles',
  summer: 'lucide:sun-medium',
  winter: 'lucide:snowflake',
}

/** Valor de 0 a 1 em palavra: até 0,33 baixa, até 0,66 média, acima alta. */
export function levelText(value: number): 'baixa' | 'média' | 'alta' {
  if (value <= 1 / 3) return 'baixa'
  if (value <= 2 / 3) return 'média'
  return 'alta'
}

export const sensoryLabels = {
  sweetness: 'Doçura',
  freshness: 'Frescor',
  intensity: 'Intensidade',
  longevity: 'Fixação',
} as const

/** Faixa de dias: "12 a 18 dias" ou "5 dias" quando min = max. */
export function dayRange(min: number, max: number): string {
  return min === max ? `${min} ${min === 1 ? 'dia' : 'dias'}` : `${min} a ${max} dias`
}

/**
 * Texto de disponibilidade em português. `compact` é o curto (cards, listas);
 * `detail` acrescenta prazo de envio. Nunca depende só de cor ou ícone.
 */
export function availabilityText(availability: Availability, variant: 'compact' | 'detail' = 'compact', signups?: number): string {
  switch (availability.state) {
    case 'ready': {
      const base = variant === 'detail'
        ? `Pronta entrega · envio em até ${availability.dispatchDays} ${availability.dispatchDays === 1 ? 'dia útil' : 'dias úteis'}`
        : 'Pronta entrega'
      return availability.lowStock ? `${base} · Últimas unidades` : base
    }
    case 'on_order': return `Sob encomenda · chega em ${dayRange(availability.leadTimeDays.min, availability.leadTimeDays.max)}`
    // Com a contagem (painel): "Lista de interesse · 7 de 20". Sem ela (cliente): sem cobrança.
    case 'interest_list':
      return signups === undefined ? 'Lista de interesse · sem cobrança' : `Lista de interesse · ${signups} de ${availability.lotMinimum}`
    case 'unavailable': return 'Indisponível'
  }
}

export const productStatusLabels = {
  draft: 'Rascunho',
  published: 'Publicado',
  inactive: 'Inativo',
} as const

export const productStatusIcons = {
  draft: 'lucide:pencil',
  published: 'lucide:circle-check',
  inactive: 'lucide:circle-slash',
} as const

export const abParticipationLabels = {
  both: 'Nas duas variantes',
  b_only: 'Só na variante B (catálogo ampliado)',
} as const

export const presentationKindLabels = { decant: 'Decant', bottle: 'Frasco' } as const
