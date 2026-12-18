import {
  type CatalogSnapshot,
  snapshotSchema,
  type TaxonomyKind,
} from "./model";
import seed from "./seed.json";

export const catalogStorageKey = "kaia-admin:products-media:v1";
export type CatalogStorage = Pick<Storage, "getItem" | "setItem">;

export function readSnapshot(
  storage: Pick<CatalogStorage, "getItem">,
): CatalogSnapshot {
  const value = storage.getItem(catalogStorageKey);
  return snapshotSchema.parse(value === null ? seed : JSON.parse(value));
}

export function usage(
  storage: Pick<CatalogStorage, "getItem">,
  type: TaxonomyKind | "color" | "size" | "guide" | "media",
  id: string,
): number | null {
  try {
    const { products, taxonomyMedia } = readSnapshot(storage);
    if (type === "color" || type === "size") {
      return products.reduce(
        (sum, product) =>
          sum +
          product.variants.filter(
            (variant) =>
              (type === "color" ? variant.colorId : variant.sizeId) === id,
          ).length,
        0,
      );
    }
    const count = products.filter((p) => {
      switch (type) {
        case "categories":
          return p.categoryId === id;
        case "collections":
          return p.collectionIds.includes(id);
        case "guide":
          return p.sizeGuideId === id;
        case "media":
          return p.media.gallery.some((image) => image.assetId === id);
        default:
          return false;
      }
    }).length;
    return type === "media"
      ? count +
          [
            ...Object.values(taxonomyMedia.categories),
            ...Object.values(taxonomyMedia.collections),
          ].filter((value) => value === id).length
      : count;
  } catch {
    return null;
  }
}
