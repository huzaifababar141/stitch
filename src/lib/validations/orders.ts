import { z } from 'zod';
import { GarmentType } from '@prisma/client';

export const createOrderSchema = z.object({
  productId: z.string().uuid().optional(),
  externalProduct: z
    .object({
      sourceUrl: z.string().url(),
      name: z.string().min(1).max(500),
      brand: z.string().max(200).optional(),
      description: z.string().max(2000).optional(),
      priceOriginal: z.number().nonnegative().nullable().optional(),
      images: z.array(z.string().url()).max(12).optional(),
      fabricMaterial: z.string().max(100).nullable().optional(),
      garmentType: z.nativeEnum(GarmentType).optional(),
    })
    .optional(),
  garmentType: z.nativeEnum(GarmentType).default('full_suit'),
  garmentSubtype: z.string().optional(),
  gender: z.enum(['female', 'male']).optional().default('female'),
  measurementProfileId: z.string().uuid().optional(),
  customMeasurements: z.record(z.string(), z.any()).optional(),
  styleConfigId: z.string().uuid().optional(),
  stylePreferences: z
    .object({
      serviceType: z.enum(['stitching', 'alteration']).optional(),
      stitchMode: z.enum(['same_as_image', 'custom']).optional(),
      gender: z.string().optional(),
      garmentSubtype: z.string().optional(),
      neckStyle: z.string().optional(),
      collarStyle: z.string().optional(),
      sleeveStyle: z.string().optional(),
      fitType: z.string().optional(),
      damanStyle: z.string().optional(),
      trouserStyle: z.string().optional(),
      pocketStyle: z.string().optional(),
      pantCoatPieces: z.enum(['only_coat', '2_piece', '3_piece']).optional(),
      waistcoatStyle: z.enum(['waistcoat', 'sherwani']).optional(),
      sherwaniStyle: z.string().optional(),
      frontOpening: z.string().optional(),
      specialInstructions: z.string().optional(),
      referenceImages: z.array(z.string().min(1)).max(4).optional(),
    })
    .passthrough()
    .optional(),
  deliveryAddressId: z.string().uuid().optional(),
  customAddress: z
    .object({
      fullName: z.string(),
      phone: z.string(),
      addressLine1: z.string(),
      city: z.string(),
      province: z.string(),
      landmark: z.string().optional(),
    })
    .optional(),
  couponCode: z.string().optional(),
  internalNotes: z.string().optional(),
  paymentMethod: z
    .enum(['bank_transfer', 'safepay'])
    .optional()
    .default('bank_transfer'),
  paymentProofUrl: z
    .string()
    .min(1)
    .max(2048)
    .refine(
      (u) =>
        u.startsWith('https://') ||
        u.startsWith('http://') ||
        u.startsWith('/uploads/'),
      'Invalid payment receipt URL'
    )
    .optional(),
  stitchingTier: z
    .enum(['basic', 'standard', 'premium', 'luxury'])
    .optional()
    .default('standard'),
});

export const createOrderItemSchema = createOrderSchema.omit({
  deliveryAddressId: true,
  customAddress: true,
  paymentMethod: true,
  paymentProofUrl: true,
});

export const createBatchOrderSchema = z.object({
  items: z
    .array(createOrderItemSchema)
    .min(1, 'At least one suit is required')
    .max(10, 'Maximum 10 suits can be placed in a single batch order'),
  deliveryAddressId: createOrderSchema.shape.deliveryAddressId,
  customAddress: createOrderSchema.shape.customAddress,
  paymentMethod: createOrderSchema.shape.paymentMethod,
  paymentProofUrl: createOrderSchema.shape.paymentProofUrl,
});

export const cancelOrderSchema = z.object({
  reason: z.string().min(5, 'Reason must be at least 5 characters long'),
});

export const submitFeedbackSchema = z
  .object({
    overallRating: z.number().int().min(1).max(5).optional(),
    rating: z.number().int().min(1).max(5).optional(),
    fitRating: z.number().int().min(1).max(5).optional(),
    qualityRating: z.number().int().min(1).max(5).optional(),
    fabricQualityRating: z.number().int().min(1).max(5).optional(),
    deliveryRating: z.number().int().min(1).max(5).optional(),
    measurementRating: z.number().int().min(1).max(5).optional(),
    comment: z.string().max(2000).optional(),
    comments: z.string().max(2000).optional(),
  })
  .refine((d) => typeof (d.overallRating ?? d.rating) === 'number', {
    message: 'Overall rating (1-5) is required',
  });
