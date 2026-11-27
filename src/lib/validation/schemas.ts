import { z } from "zod";
export const phoneBD = z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "invalid_phone");
export const registerSchema = z.object({
  name: z.string().trim().min(2).max(80), email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8).max(100).regex(/[A-Za-z]/).regex(/\d/), phone: phoneBD.optional(),
});
export const cartAddSchema = z.object({ variantId: z.string().min(1), quantity: z.number().int().min(1).max(20) });
export const cartPatchSchema = z.object({ quantity: z.number().int().min(0).max(20).optional(), variantId: z.string().optional() });
export const checkoutSchema = z.object({
  idempotencyKey: z.string().min(16).max(64),
  customerName: z.string().trim().min(2).max(80), phone: phoneBD,
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("").transform(() => undefined)),
  district: z.string().trim().min(2).max(40), area: z.string().trim().min(2).max(80),
  addressLine: z.string().trim().min(5).max(250),
  paymentMethod: z.enum(["COD", "BKASH", "NAGAD", "SSLCOMMERZ"]),
  couponCode: z.string().trim().toUpperCase().max(40).optional(), locale: z.enum(["en", "bn"]).default("en"),
});
export const productInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/), sku: z.string().min(2).max(40),
  titleEn: z.string().min(2).max(160), titleBn: z.string().min(2).max(160),
  descriptionEn: z.string().min(1), descriptionBn: z.string().min(1),
  materials: z.string().optional(), careInstructions: z.string().optional(), dimensions: z.string().optional(),
  priceMinor: z.number().int().min(0), compareAtMinor: z.number().int().min(0).nullable().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"), isFeatured: z.boolean().default(false),
  categoryIds: z.array(z.string()).default([]),
  images: z.array(z.object({ url: z.string().url(), publicId: z.string().optional(), altEn: z.string().optional(), altBn: z.string().optional() })).default([]),
  primaryImageIndex: z.number().int().min(0).default(0),
  variants: z.array(z.object({ id: z.string().optional(), sku: z.string().min(2), color: z.string().nullable().optional(),
    size: z.string().nullable().optional(), priceMinor: z.number().int().min(0).nullable().optional(), onHand: z.number().int().min(0), lowStockAt: z.number().int().min(0).default(3) })).min(1),
});
export const categoryInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/), nameEn: z.string().min(2), nameBn: z.string().min(2),
  descriptionEn: z.string().optional(), descriptionBn: z.string().optional(), imageUrl: z.string().url().optional(),
  sortOrder: z.number().int().default(0), isActive: z.boolean().default(true),
});
export const couponInputSchema = z.object({
  code: z.string().trim().toUpperCase().min(3).max(40), type: z.enum(["FIXED", "PERCENT"]), value: z.number().int().min(1),
  minOrderMinor: z.number().int().min(0).default(0), maxDiscountMinor: z.number().int().min(1).nullable().optional(),
  startsAt: z.coerce.date().nullable().optional(), expiresAt: z.coerce.date().nullable().optional(),
  usageLimit: z.number().int().min(1).nullable().optional(), perCustomerLimit: z.number().int().min(1).nullable().optional(),
  categoryIds: z.array(z.string()).default([]), isActive: z.boolean().default(true),
}).refine((c) => c.type !== "PERCENT" || c.value <= 100, { message: "percent_max_100", path: ["value"] });
export const orderStatusSchema = z.object({
  status: z.enum(["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]),
  cancelReason: z.string().max(300).optional(), internalNote: z.string().max(1000).optional(),
});
export const settingsSchema = z.object({
  store: z.object({ brandName: z.string().min(1), logoUrl: z.string().url().nullable(), contactEmail: z.string().email().nullable(),
    contactPhone: z.string().nullable(), whatsappNumber: z.string().nullable(), address: z.string().nullable(),
    facebookUrl: z.string().url().nullable(), instagramUrl: z.string().url().nullable(),
    defaultLocale: z.enum(["en", "bn"]), seoTitle: z.string().nullable(), seoDescription: z.string().nullable(),
    enabledPayments: z.array(z.enum(["COD", "BKASH", "NAGAD", "SSLCOMMERZ"])).min(1) }).partial(),
  shipping: z.object({ insideDhakaMinor: z.number().int().min(0), outsideDhakaMinor: z.number().int().min(0),
    freeThresholdMinor: z.number().int().min(0).nullable(), districtOverrides: z.record(z.number().int().min(0)).nullable(),
    estimateInsideDhaka: z.string(), estimateOutsideDhaka: z.string(), reservationMinutes: z.number().int().min(5).max(1440) }).partial(),
});
