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

/** Texto curto de disponibilidade. Até a MIR-94 trazer o componente próprio. */
export function availabilityText(availability: Availability): string {
  switch (availability.state) {
    case 'ready': return availability.lowStock ? 'Pronta entrega · últimas unidades' : 'Pronta entrega'
    case 'on_order': return `Encomenda · chega em ${availability.leadTimeDays.min} a ${availability.leadTimeDays.max} dias`
    case 'interest_list': return 'Lista de interesse'
    case 'unavailable': return 'Indisponível'
  }
}
