import { z } from "zod";
import { catalogFields } from "../catalog-taxonomy/model";

export const attributeStatus = z.enum(["active", "archived"]);
export const colorFields = catalogFields
  .pick({ name: true, slug: true, sortOrder: true })
  .extend({
    hexCode: z
      .string()
      .trim()
      .regex(/^#[0-9a-f]{6}$/i, "رنگ را در قالب ‎#RRGGBB‎ وارد کنید.")
      .transform((value) => value.toUpperCase()),
  });
export const sizeFields = catalogFields
  .pick({ description: true, sortOrder: true })
  .extend({
    displayName: catalogFields.shape.name,
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(
        /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/,
        "کد سایز باید از حروف لاتین، ارقام یا خط تیره تشکیل شود.",
      )
      .max(24, "کد سایز حداکثر ۲۴ نویسه است."),
  });

export const measurementLabels = {
  chest: "عرض سینه",
  length: "قد لباس",
  shoulder: "عرض شانه",
  sleeve: "قد آستین",
} as const;
export type MeasurementKey = keyof typeof measurementLabels;
const measurementKeys = z.enum(["chest", "length", "shoulder", "sleeve"]);
const definition = z.strictObject({
  id: z.string().min(1),
  key: measurementKeys,
  label: catalogFields.shape.name,
  sortOrder: catalogFields.shape.sortOrder,
});
const positiveMeasurement = z
  .number("مقدار اندازه را وارد کنید.")
  .positive("مقدار اندازه باید مثبت باشد.")
  .refine(
    (value) =>
      Number.isSafeInteger(Math.round(value * 100)) &&
      Number(value.toFixed(2)) === value,
    "مقدار اندازه حداکثر دو رقم اعشار دارد.",
  );
const guideRow = z.strictObject({
  sizeId: z.string().min(1),
  values: z.record(z.string(), positiveMeasurement),
});
const guideShape = z.strictObject({
  name: catalogFields.shape.name,
  description: catalogFields.shape.description,
  compatibleCategoryIds: z.array(z.string().min(1)),
  measurementUnit: z.literal("cm"),
  measurementBasis: z.literal("garment"),
  measurements: z
    .array(definition)
    .min(1, "حداقل یک ستون اندازه‌گیری اضافه کنید.")
    .max(4),
  rows: z.array(guideRow).min(1, "حداقل یک ردیف سایز اضافه کنید."),
  measurementInstructions: z
    .string()
    .trim()
    .max(2000, "راهنما حداکثر ۲۰۰۰ نویسه است."),
});

function unique(values: readonly string[]) {
  return new Set(values).size === values.length;
}

export const guideFields = guideShape.superRefine((guide, context) => {
  if (!unique(guide.compatibleCategoryIds))
    context.addIssue({
      code: "custom",
      path: ["compatibleCategoryIds"],
      message: "دسته‌بندی تکراری است.",
    });
  const ids = guide.measurements.map(({ id }) => id);
  if (!unique(ids) || !unique(guide.measurements.map(({ key }) => key))) {
    context.addIssue({
      code: "custom",
      path: ["measurements"],
      message: "ستون اندازه‌گیری تکراری است.",
    });
  }
  if (!unique(guide.rows.map(({ sizeId }) => sizeId))) {
    context.addIssue({
      code: "custom",
      path: ["rows"],
      message: "سایز تکراری است.",
    });
  }
  for (const [index, row] of guide.rows.entries()) {
    for (const id of ids) {
      if (!Object.hasOwn(row.values, id)) {
        context.addIssue({
          code: "custom",
          path: ["rows", index, "values", id],
          message: "مقدار این اندازه را وارد کنید.",
        });
      }
    }
    if (Object.keys(row.values).some((id) => !ids.includes(id))) {
      context.addIssue({
        code: "custom",
        path: ["rows", index],
        message: "ردیف به ستون نامعتبر ارجاع می‌دهد.",
      });
    }
  }
});

const metadata = {
  id: z.string().min(1),
  status: attributeStatus,
  revision: z.number().int().positive(),
  createdAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime().nullable(),
};

export const colorRecord = colorFields.extend(metadata);
export const sizeRecord = sizeFields.extend(metadata);
export const guideRecord = guideFields.safeExtend(metadata);

export type ColorFields = z.infer<typeof colorFields>;
export type SizeFields = z.infer<typeof sizeFields>;
export type GuideFields = z.infer<typeof guideFields>;
export type AttributeStatus = z.infer<typeof attributeStatus>;
export type Color = z.infer<typeof colorRecord> & { usageCount: number | null };
export type Size = z.infer<typeof sizeRecord> & { usageCount: number | null };
export type SizeGuide = z.infer<typeof guideRecord> & {
  usageCount: number | null;
};

export function parseLocalizedMeasurement(input: string): number | undefined {
  const value = input
    .trim()
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/٫/g, ".");
  return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : undefined;
}
