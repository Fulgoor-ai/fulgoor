import type { z } from 'zod'
import type {
  accordSchema,
  availabilitySchema,
  occasionSchema,
  olfactoryNotesSchema,
  presentationKindSchema,
  presentationSchema,
  productImageSchema,
  productListSchema,
  productSchema,
  productSummarySchema,
  sensoryProfileSchema,
} from '../schemas/product'

export type Availability = z.infer<typeof availabilitySchema>
export type AvailabilityState = Availability['state']
export type PresentationKind = z.infer<typeof presentationKindSchema>
export type Presentation = z.infer<typeof presentationSchema>
export type ProductImage = z.infer<typeof productImageSchema>
export type SensoryProfile = z.infer<typeof sensoryProfileSchema>
export type SensoryDimension = keyof SensoryProfile
export type OlfactoryNotes = z.infer<typeof olfactoryNotesSchema>
export type Accord = z.infer<typeof accordSchema>
export type Occasion = z.infer<typeof occasionSchema>
export type Product = z.infer<typeof productSchema>
export type ProductSummary = z.infer<typeof productSummarySchema>
export type ProductList = z.infer<typeof productListSchema>
