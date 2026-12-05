import type { z } from 'zod'
import type {
  availabilitySchema,
  presentationSchema,
  productImageSchema,
  productSummarySchema,
  sensoryProfileSchema,
} from '../schemas/product'

export type Availability = z.infer<typeof availabilitySchema>
export type AvailabilityState = Availability['state']
export type Presentation = z.infer<typeof presentationSchema>
export type ProductImage = z.infer<typeof productImageSchema>
export type SensoryProfile = z.infer<typeof sensoryProfileSchema>
export type ProductSummary = z.infer<typeof productSummarySchema>
