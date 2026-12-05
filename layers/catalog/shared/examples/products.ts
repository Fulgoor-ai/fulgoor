// Exemplos do catálogo (MIR-61). DADOS FICTÍCIOS para construir e testar a UI:
// nomes de mercado, mas notas, perfis e textos são inventados e não descrevem o perfume real.
// Cobrem os casos de borda das telas:
//   - nome com 40+ caracteres (`ameer-al-oudh-intense-oud-edicao-inverno`)
//   - preço acima de R$ 1.000 (`amber-oud-gold`, frasco)
//   - perfume sem imagem (`ameer…`) e sem acordes (`yara`)
//   - o mesmo perfume com 5 ml `ready` e 100 ml `on_order` (`khamrah`)
//   - um `interest_list` (`ameer…`) e um `unavailable` (`badee-al-oud`)
// Os 4 primeiros são pronta entrega (variante A e B). Os 4 últimos são extras (só variante B).
import type { Availability, Product } from '../types/product'
import type { AbParticipation } from '../types/admin'

const ready = (dispatchDays = 1, lowStock = false): Availability => ({ state: 'ready', dispatchDays, lowStock })
const onOrder = (min: number, max: number): Availability => ({
  state: 'on_order',
  leadTimeDays: { min, max },
  confirmedUntil: '2027-03-31T23:59:59.000Z',
})
const interest = (lotMinimum: number): Availability => ({ state: 'interest_list', lotMinimum })
const unavailable: Availability = { state: 'unavailable' }

const frasco = (name: string) => [{ url: '/amostras/frasco.svg', alt: `Frasco de ${name}` }]

export const exampleProducts: Product[] = [
  {
    id: 'prd_khamrah',
    slug: 'khamrah',
    brand: 'Lattafa',
    name: 'Khamrah',
    version: 'Eau de Parfum',
    description: 'Doce e envolvente, com calda de tâmara e especiarias quentes. Pensado para noites frias e jantares.',
    notes: { top: ['Canela', 'Noz-moscada', 'Bergamota'], heart: ['Tâmara', 'Praliné', 'Tuberosa'], base: ['Baunilha', 'Fava-tonka', 'Âmbar'] },
    profile: { sweetness: 0.85, freshness: 0.2, intensity: 0.8, longevity: 0.9 },
    accords: ['warm', 'sweet', 'gourmand', 'amber'],
    occasions: ['night', 'winter', 'date'],
    sourceUrl: 'https://example.com/khamrah',
    images: frasco('Khamrah'),
    presentations: [
      { id: 'pre_khamrah_decant_5', kind: 'decant', volumeMl: 5, priceCents: 3900, availability: ready(1) },
      { id: 'pre_khamrah_bottle_100', kind: 'bottle', volumeMl: 100, priceCents: 32900, availability: onOrder(12, 20) },
    ],
  },
  {
    id: 'prd_asad',
    slug: 'asad',
    brand: 'Lattafa',
    name: 'Asad',
    version: 'Eau de Parfum',
    description: 'Amadeirado com um toque de pimenta e baunilha seca. Marcante sem ser doce.',
    notes: { top: ['Pimenta-preta', 'Tabaco', 'Abacaxi'], heart: ['Patchouli', 'Café'], base: ['Baunilha', 'Âmbar', 'Madeira seca'] },
    profile: { sweetness: 0.5, freshness: 0.3, intensity: 0.75, longevity: 0.8 },
    accords: ['woody', 'spicy', 'amber'],
    occasions: ['night', 'work', 'winter'],
    sourceUrl: 'https://example.com/asad',
    images: frasco('Asad'),
    presentations: [
      { id: 'pre_asad_decant_5', kind: 'decant', volumeMl: 5, priceCents: 2900, availability: ready(1) },
      { id: 'pre_asad_bottle_100', kind: 'bottle', volumeMl: 100, priceCents: 22900, availability: ready(2) },
    ],
  },
  {
    id: 'prd_hawas-ice',
    slug: 'hawas-ice',
    brand: 'Rasasi',
    name: 'Hawas Ice',
    version: null,
    description: 'Fresco e aquático, com um frio de menta e frutas. Para o calor e para a academia.',
    notes: { top: ['Menta', 'Maçã', 'Limão'], heart: ['Notas marinhas', 'Lavanda'], base: ['Almíscar', 'Âmbar-cinza'] },
    profile: { sweetness: 0.3, freshness: 0.95, intensity: 0.55, longevity: 0.6 },
    accords: ['fresh', 'aquatic', 'citrus'],
    occasions: ['day', 'gym', 'summer'],
    sourceUrl: 'https://example.com/hawas-ice',
    images: frasco('Hawas Ice'),
    presentations: [
      { id: 'pre_hawas-ice_decant_5', kind: 'decant', volumeMl: 5, priceCents: 4500, availability: ready(1, true) },
      { id: 'pre_hawas-ice_bottle_100', kind: 'bottle', volumeMl: 100, priceCents: 41900, availability: onOrder(15, 25) },
    ],
  },
  {
    id: 'prd_yara',
    slug: 'yara',
    brand: 'Lattafa',
    name: 'Yara',
    version: 'Eau de Parfum',
    description: 'Suave e cremoso, de uma doçura macia. Fácil de usar no dia a dia.',
    notes: { top: ['Orquídea', 'Heliotrópio'], heart: ['Frutas vermelhas'], base: ['Baunilha', 'Almíscar'] },
    profile: { sweetness: 0.8, freshness: 0.4, intensity: 0.45, longevity: 0.55 },
    accords: [], // perfume sem acordes cadastrados
    occasions: ['day', 'date'],
    sourceUrl: null,
    images: frasco('Yara'),
    presentations: [
      { id: 'pre_yara_decant_5', kind: 'decant', volumeMl: 5, priceCents: 2700, availability: ready(2) },
    ],
  },
  // --- extras (só variante B) ---
  {
    id: 'prd_amber-oud-gold',
    slug: 'amber-oud-gold',
    brand: 'Al Haramain',
    name: 'Amber Oud Gold Edition',
    version: 'Eau de Parfum',
    description: 'Oud âmbar, resinoso e luxuoso. Um perfume de ocasião especial.',
    notes: { top: ['Bergamota', 'Maçã verde'], heart: ['Rosa', 'Jasmim'], base: ['Oud', 'Âmbar', 'Sândalo'] },
    profile: { sweetness: 0.6, freshness: 0.35, intensity: 0.9, longevity: 0.95 },
    accords: ['oud', 'amber', 'woody'],
    occasions: ['special', 'night'],
    sourceUrl: 'https://example.com/amber-oud-gold',
    images: frasco('Amber Oud Gold Edition'),
    presentations: [
      { id: 'pre_amber-oud-gold_decant_5', kind: 'decant', volumeMl: 5, priceCents: 6900, availability: onOrder(10, 18) },
      { id: 'pre_amber-oud-gold_bottle_120', kind: 'bottle', volumeMl: 120, priceCents: 129900, availability: onOrder(15, 25) }, // acima de R$ 1.000
    ],
  },
  {
    id: 'prd_ameer-al-oudh-intense-oud-edicao-inverno',
    slug: 'ameer-al-oudh-intense-oud-edicao-inverno',
    brand: 'Lattafa',
    name: 'Ameer Al Oudh Intense Oud Edição Especial de Inverno', // 52 caracteres
    version: null,
    description: 'Oud intenso e defumado, com um fundo de baunilha. Para quem gosta de perfume que se anuncia.',
    notes: { top: ['Cardamomo', 'Açafrão'], heart: ['Oud', 'Incenso'], base: ['Baunilha', 'Couro'] },
    profile: { sweetness: 0.55, freshness: 0.1, intensity: 0.95, longevity: 0.9 },
    accords: ['oud', 'smoky', 'leather'],
    occasions: ['winter', 'night'],
    sourceUrl: null,
    images: [], // perfume sem imagem
    presentations: [
      { id: 'pre_ameer_decant_5', kind: 'decant', volumeMl: 5, priceCents: 3500, availability: interest(6) },
      { id: 'pre_ameer_bottle_100', kind: 'bottle', volumeMl: 100, priceCents: 27900, availability: interest(4) },
    ],
  },
  {
    id: 'prd_badee-al-oud',
    slug: 'badee-al-oud',
    brand: 'Lattafa',
    name: 'Bade\'e Al Oud Sublime',
    version: 'Eau de Parfum',
    description: 'Oud floral e cremoso, com abertura frutada.',
    notes: { top: ['Pêra', 'Maçã'], heart: ['Jasmim', 'Rosa'], base: ['Oud', 'Baunilha'] },
    profile: { sweetness: 0.65, freshness: 0.3, intensity: 0.7, longevity: 0.75 },
    accords: ['oud', 'floral', 'sweet'],
    occasions: ['date', 'night'],
    sourceUrl: 'https://example.com/badee-al-oud',
    images: frasco('Bade\'e Al Oud Sublime'),
    presentations: [
      { id: 'pre_badee_decant_5', kind: 'decant', volumeMl: 5, priceCents: 3200, availability: unavailable },
      { id: 'pre_badee_bottle_100', kind: 'bottle', volumeMl: 100, priceCents: 25900, availability: unavailable },
    ],
  },
  {
    id: 'prd_oud-for-glory',
    slug: 'oud-for-glory',
    brand: 'Swiss Arabian',
    name: 'Oud for Glory',
    version: null,
    description: 'Oud seco com especiarias e uma fumaça leve. Elegante e sóbrio.',
    notes: { top: ['Noz-moscada', 'Açafrão'], heart: ['Oud', 'Patchouli'], base: ['Couro', 'Âmbar'] },
    profile: { sweetness: 0.4, freshness: 0.15, intensity: 0.85, longevity: 0.85 },
    accords: ['oud', 'spicy', 'leather'],
    occasions: ['work', 'winter'],
    sourceUrl: 'https://example.com/oud-for-glory',
    images: frasco('Oud for Glory'),
    presentations: [
      { id: 'pre_oud-for-glory_decant_5', kind: 'decant', volumeMl: 5, priceCents: 5100, availability: onOrder(10, 18) },
    ],
  },
]

/** Participação de cada exemplo no teste A/B: os 4 primeiros em A e B, os extras só em B. */
export const exampleParticipation: Record<string, AbParticipation> = Object.fromEntries(
  exampleProducts.map((p, i) => [p.id, i < 4 ? 'both' : 'b_only']),
)
