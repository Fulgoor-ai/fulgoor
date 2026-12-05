import type { z } from 'zod'
import type {
  abParticipationSchema,
  adminPresentationSchema,
  adminProductSchema,
  interestSignupInputSchema,
  interestSignupSchema,
  presentationInputSchema,
  productInputSchema,
  productPatchSchema,
  productStatusSchema,
  stockAdjustmentInputSchema,
  stockAdjustmentSchema,
  stockHistoryEntrySchema,
  stockLotInputSchema,
  stockLotSchema,
  supplierOfferInputSchema,
  supplierOfferSchema,
} from '../schemas/admin'
import type { catalogErrorCodeSchema, catalogErrorSchema } from '../schemas/errors'

export type ProductStatus = z.infer<typeof productStatusSchema>
export type AbParticipation = z.infer<typeof abParticipationSchema>
export type PresentationInput = z.infer<typeof presentationInputSchema>
export type ProductInput = z.infer<typeof productInputSchema>
export type ProductPatch = z.infer<typeof productPatchSchema>
export type AdminPresentation = z.infer<typeof adminPresentationSchema>
export type AdminProduct = z.infer<typeof adminProductSchema>
export type StockLot = z.infer<typeof stockLotSchema>
export type StockLotInput = z.infer<typeof stockLotInputSchema>
export type StockAdjustment = z.infer<typeof stockAdjustmentSchema>
export type StockAdjustmentInput = z.infer<typeof stockAdjustmentInputSchema>
export type StockHistoryEntry = z.infer<typeof stockHistoryEntrySchema>
export type SupplierOffer = z.infer<typeof supplierOfferSchema>
export type SupplierOfferInput = z.infer<typeof supplierOfferInputSchema>
export type InterestSignup = z.infer<typeof interestSignupSchema>
export type InterestSignupInput = z.infer<typeof interestSignupInputSchema>
export type CatalogErrorCode = z.infer<typeof catalogErrorCodeSchema>
export type CatalogError = z.infer<typeof catalogErrorSchema>
