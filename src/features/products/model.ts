import { z } from "zod";
import { catalogFields } from "../catalog-taxonomy/model";

export const priceSchema = z
  .strictObject({
    amount: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    compareAt: z
      .number()
      .int()
      .positive()
      .max(Number.MAX_SAFE_INTEGER)
      .nullable(),
  })
  .refine(({ amount, compareAt }) => compareAt === null || compareAt > amount);
export type Price = z.infer<typeof priceSchema>;
export const skuSchema = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/);
const id = z.string().min(1).max(128);
const distinct = z.array(id).refine((ids) => new Set(ids).size === ids.length);
export const generalSchema = catalogFields
  .pick({ name: true, slug: true })
  .extend({
    categoryId: id,
    collectionIds: distinct,
    sizeGuideId: id.nullable(),
  });
export const contentSchema = z.strictObject({
  description: z.string().trim().max(8000),
  designNote: z.string().trim().max(3000),
  specifications: z
    .array(
      z.strictObject({
        label: z.string().trim().min(1).max(120),
        value: z.string().trim().min(1).max(600),
      }),
    )
    .max(50),
  care: z.array(z.string().trim().min(1).max(500)).max(25),
});
export const variantInput = z.strictObject({
  colorId: id,
  sizeId: id,
  sku: skuSchema,
});
export const variantSchema = variantInput.extend({
  id,
  status: z.enum(["active", "archived"]),
  price: priceSchema.nullable(),
  createdAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime().nullable(),
});
export const associationSchema = z.strictObject({
  assetId: id,
  colorId: id.nullable(),
  alt: z.string().trim().min(1).max(240).nullable(),
});
export const gallerySchema = z
  .strictObject({
    primaryId: id.nullable(),
    gallery: z.array(associationSchema).max(50),
  })
  .refine(
    ({ primaryId, gallery }) =>
      new Set(gallery.map(({ assetId }) => assetId)).size === gallery.length &&
      (primaryId === null ||
        gallery.some(({ assetId }) => assetId === primaryId)),
  );
export const productSchema = generalSchema.extend({
  id,
  revision: z.number().int().positive(),
  status: z.enum(["draft", "published", "archived"]),
  content: contentSchema,
  variants: z.array(variantSchema),
  price: priceSchema.nullable(),
  media: gallerySchema,
  createdAt: z.string().nullable(),
  updatedAt: z.iso.datetime().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  archivedAt: z.iso.datetime().nullable(),
});
export type Product = z.infer<typeof productSchema>;
export type Variant = z.infer<typeof variantSchema>;
export type VariantInput = z.infer<typeof variantInput>;
export type ProductGeneral = z.infer<typeof generalSchema>;
export type ProductContent = z.infer<typeof contentSchema>;
export type ProductGallery = z.infer<typeof gallerySchema>;

export const mediaSchema = z.strictObject({
  id,
  name: z.string().trim().min(1).max(240),
  alt: z.string().trim().min(1).max(240),
  status: z.enum(["active", "archived"]),
  revision: z.number().int().positive(),
  source: z.enum(["handoff", "local"]),
  reference: z.string().nullable(),
  mimeType: z.string().nullable(),
  sizeBytes: z.number().int().positive().nullable(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  createdAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime().nullable(),
});
export type MediaAsset = z.infer<typeof mediaSchema>;
export type TaxonomyKind = "categories" | "collections";

export const snapshotSchema = z.strictObject({
  products: z.array(productSchema),
  media: z.array(mediaSchema),
  taxonomyMedia: z.object({
    categories: z.record(z.string(), id.nullable()),
    collections: z.record(z.string(), id.nullable()),
  }),
});
export type CatalogSnapshot = z.infer<typeof snapshotSchema>;
export const effectivePrice = (product: Product, variant: Variant) =>
  variant.price ?? product.price;
export function priceRange(product: Product) {
  const values = product.variants
    .filter(({ status }) => status === "active")
    .flatMap((variant) => {
      const price = effectivePrice(product, variant);
      return price ? [price.amount] : [];
    });
  if (values.length === 0)
    return product.price
      ? { min: product.price.amount, max: product.price.amount }
      : null;
  return { min: Math.min(...values), max: Math.max(...values) };
}
