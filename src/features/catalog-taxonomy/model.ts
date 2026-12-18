import { z } from "zod";

export const categoryStatuses = ["active", "archived"] as const;
export const collectionStatuses = ["draft", "published", "archived"] as const;
export type CategoryStatus = (typeof categoryStatuses)[number];
export type CollectionStatus = (typeof collectionStatuses)[number];
export type CatalogStatus = CategoryStatus | CollectionStatus;

export const catalogFields = z.strictObject({
  name: z
    .string()
    .trim()
    .min(1, "نام را وارد کنید.")
    .max(120, "نام حداکثر ۱۲۰ نویسه است."),
  slug: z
    .string()
    .trim()
    .min(1, "اسلاگ را وارد کنید.")
    .max(80, "اسلاگ حداکثر ۸۰ نویسه است.")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "فقط حروف کوچک لاتین، رقم و خط تیرهٔ میانی مجاز است.",
    ),
  description: z.string().trim().max(1000, "توضیحات حداکثر ۱۰۰۰ نویسه است."),
  sortOrder: z
    .number("ترتیب نمایش را وارد کنید.")
    .int("ترتیب نمایش باید عدد صحیح باشد.")
    .min(0, "ترتیب نمایش نمی‌تواند منفی باشد.")
    .max(9999, "ترتیب نمایش حداکثر ۹۹۹۹ است."),
});

export const categorySchema = catalogFields;
export const collectionSchema = catalogFields;
export const collectionPublicationSchema = collectionSchema.extend({
  description: collectionSchema.shape.description.min(
    1,
    "برای انتشار، توضیحات کالکشن را وارد کنید.",
  ),
});

export type CatalogFields = z.infer<typeof catalogFields>;
export type MediaReference = { src: string; alt: string; assetId?: string };

export interface CatalogRow<S extends CatalogStatus> extends CatalogFields {
  id: string;
  status: S;
  image: MediaReference | null;
  productCount: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  publishedAt: string | null;
  revision: number;
}

export type Category = Omit<CatalogRow<CategoryStatus>, "publishedAt">;
export type Collection = CatalogRow<CollectionStatus>;
export type CatalogSort = "sortOrder" | "name" | "updatedAt";
export const catalogPageSizes = [10, 20, 50, 100] as const;

export interface CatalogQuery<S extends CatalogStatus> {
  search: string;
  status: S | "all";
  page: number;
  pageSize: number;
  sortBy: CatalogSort;
  sortDirection: "asc" | "desc";
}
export interface CatalogPage<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
