import { z } from "zod";
import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import {
  type Permission,
  permissions as p,
} from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { CatalogError } from "../catalog-taxonomy/mock-store";
import { type CatalogPage, catalogPageSizes } from "../catalog-taxonomy/model";
import { createCategoryService } from "../categories/service";
import { createCollectionService } from "../collections/service";
import { assertNoStockCommitments } from "../inventory/storage";
import { createAttributeServices } from "../product-attributes/service";
import {
  type CatalogSnapshot,
  contentSchema,
  effectivePrice,
  gallerySchema,
  generalSchema,
  mediaSchema,
  type Price,
  type Product,
  type ProductContent,
  type ProductGallery,
  type ProductGeneral,
  priceRange,
  priceSchema,
  skuSchema,
  type TaxonomyKind,
  type VariantInput,
  variantInput,
} from "./model";
import {
  type CatalogStorage,
  catalogStorageKey,
  readSnapshot,
  usage,
} from "./snapshot";

type Actor = AdminIdentity | null;
type Runtime = {
  enabled: boolean;
  getStorage: () => CatalogStorage;
  now?: () => Date;
};
export type ProductQuery = {
  search: string;
  categoryId?: string;
  collectionId?: string;
  status?: Product["status"];
  page: number;
  pageSize: number;
  sort: "name" | "updatedAt" | "price";
};
export type PublicationCheck = {
  label: string;
  ok: boolean;
  warning?: boolean;
};

function requireValid<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) throw new CatalogError("VALIDATION_FAILED");
  return result.data;
}

const collator = new Intl.Collator("fa", { numeric: true });

export function createProductServices(runtime: Runtime) {
  const categories = createCategoryService(runtime);
  const collections = createCollectionService(runtime);
  const attributes = createAttributeServices(runtime);
  const now = () => (runtime.now?.() ?? new Date()).toISOString();

  function requirePermission(actor: Actor, permission: Permission) {
    if (!runtime.enabled) throw new CatalogError("UNAVAILABLE");
    if (!hasPermission(actor, permission)) throw new CatalogError("FORBIDDEN");
  }
  function snapshot() {
    try {
      return readSnapshot(runtime.getStorage());
    } catch {
      throw new CatalogError("UNAVAILABLE");
    }
  }
  function commit(data: CatalogSnapshot) {
    try {
      runtime.getStorage().setItem(catalogStorageKey, JSON.stringify(data));
    } catch {
      throw new CatalogError("UNAVAILABLE");
    }
  }
  function findProduct(data: CatalogSnapshot, id: string) {
    const product = data.products.find((item) => item.id === id);
    if (!product) throw new CatalogError("NOT_FOUND");
    return product;
  }
  function writable(data: CatalogSnapshot, id: string, revision: number) {
    const row = findProduct(data, id);
    if (row.revision !== revision) throw new CatalogError("STALE_REVISION");
    if (row.status === "archived") throw new CatalogError("INVALID_TRANSITION");
    return row;
  }
  function writeProduct(data: CatalogSnapshot, product: Product) {
    const next = {
      ...product,
      revision: product.revision + 1,
      updatedAt: now(),
    };
    commit({
      ...data,
      products: data.products.map((item) =>
        item.id === next.id ? next : item,
      ),
    });
    return next;
  }
  function uniqueSlug(data: CatalogSnapshot, slug: string, id?: string) {
    if (data.products.some((p) => p.id !== id && p.slug === slug))
      throw new CatalogError("DUPLICATE_SLUG");
  }

  async function references(actor: Actor) {
    requirePermission(actor, p.productsRead);
    async function all<T>(read: (page: number) => Promise<CatalogPage<T>>) {
      const first = await read(1);
      const pages = Math.ceil(first.total / first.pageSize);
      const rest = await Promise.all(
        Array.from({ length: Math.max(0, pages - 1) }, (_, index) =>
          read(index + 2),
        ),
      );
      return [first, ...rest].flatMap(({ items }) => items);
    }
    const query = {
      search: "",
      status: "all",
      page: 1,
      pageSize: 100,
      sortBy: "sortOrder",
      sortDirection: "asc",
    } as const;
    const [categoryRows, collectionRows, colors, sizes, guides] =
      await Promise.all([
        hasPermission(actor, p.categoriesRead)
          ? all((page) => categories.list(actor, { ...query, page }))
          : [],
        hasPermission(actor, p.collectionsRead)
          ? all((page) => collections.list(actor, { ...query, page }))
          : [],
        hasPermission(actor, p.attributesRead)
          ? all((page) => attributes.colors.list(actor, { ...query, page }))
          : [],
        hasPermission(actor, p.attributesRead)
          ? all((page) => attributes.sizes.list(actor, { ...query, page }))
          : [],
        hasPermission(actor, p.attributesRead)
          ? all((page) => attributes.guides.list(actor, { ...query, page }))
          : [],
      ]);
    return {
      categories: categoryRows,
      collections: collectionRows,
      colors,
      sizes,
      guides,
      media: hasPermission(actor, p.mediaRead) ? snapshot().media : [],
    };
  }
  type Refs = Awaited<ReturnType<typeof references>>;
  function guideValid(
    product: Pick<Product, "categoryId" | "sizeGuideId" | "variants">,
    refs: Refs,
  ) {
    if (!product.sizeGuideId) return true;
    const guide = refs.guides.find(
      (item) => item.id === product.sizeGuideId && item.status === "active",
    );
    return Boolean(
      guide?.compatibleCategoryIds.includes(product.categoryId) &&
        product.variants.every(
          (variant) =>
            variant.status === "archived" ||
            guide.rows.some(({ sizeId }) => sizeId === variant.sizeId),
        ),
    );
  }
  function validateGeneral(
    fields: ProductGeneral,
    refs: Refs,
    previous?: Product,
  ) {
    const category = refs.categories.find(({ id }) => id === fields.categoryId);
    if (
      !category ||
      (category.status !== "active" && previous?.categoryId !== category.id)
    )
      throw new CatalogError("VALIDATION_FAILED");
    for (const id of fields.collectionIds) {
      const collection = refs.collections.find((item) => item.id === id);
      if (
        !collection ||
        (collection.status !== "published" &&
          !previous?.collectionIds.includes(id))
      )
        throw new CatalogError("VALIDATION_FAILED");
    }
    if (!guideValid({ ...fields, variants: previous?.variants ?? [] }, refs))
      throw new CatalogError("VALIDATION_FAILED");
  }

  function readiness(
    product: Product,
    refs: Refs,
    data: CatalogSnapshot,
  ): PublicationCheck[] {
    const active = product.variants.filter(({ status }) => status === "active");
    const skus = data.products.flatMap(({ variants }) =>
      variants.map(({ sku }) => sku.toUpperCase()),
    );
    return [
      {
        label: "نام، اسلاگ یکتا و دسته‌بندی فعال",
        ok: Boolean(
          product.name.trim() &&
            data.products.filter(({ slug }) => slug === product.slug).length ===
              1 &&
            refs.categories.some(
              ({ id, status }) =>
                id === product.categoryId && status === "active",
            ),
        ),
      },
      {
        label: "کالکشن‌های منتشرشده",
        ok: product.collectionIds.every((id) =>
          refs.collections.some(
            (row) => row.id === id && row.status === "published",
          ),
        ),
      },
      {
        label: "توضیحات محصول",
        ok: Boolean(product.content.description.trim()),
      },
      {
        label: "تصویر اصلی و پیوندهای رسانه‌ای معتبر",
        ok: Boolean(
          product.media.primaryId &&
            product.media.gallery.every(
              ({ assetId, colorId }) =>
                data.media.some(
                  ({ id, status }) => id === assetId && status === "active",
                ) &&
                (!colorId ||
                  active.some((variant) => variant.colorId === colorId)),
            ),
        ),
      },
      {
        label: "تنوع فعال، رنگ و سایز معتبر و SKU یکتا",
        ok:
          active.length > 0 &&
          active.every(
            (v) =>
              refs.colors.some(
                ({ id, status }) => id === v.colorId && status === "active",
              ) &&
              refs.sizes.some(
                ({ id, status }) => id === v.sizeId && status === "active",
              ) &&
              skus.filter((sku) => sku === v.sku.toUpperCase()).length === 1,
          ),
      },
      {
        label: "قیمت معتبر برای هر تنوع فعال",
        ok:
          active.length > 0 &&
          active.every((v) => effectivePrice(product, v) !== null),
      },
      {
        label: "راهنمای سایز سازگار با دسته و سایزها",
        ok: guideValid(product, refs),
      },
      {
        label: "پیشنهاد: راهنمای سایز را بررسی کنید.",
        ok: Boolean(product.sizeGuideId),
        warning: true,
      },
    ];
  }
  function skuAvailable(data: CatalogSnapshot, sku: string, except?: string) {
    if (
      data.products.some(({ variants }) =>
        variants.some(
          (v) => v.id !== except && v.sku.toUpperCase() === sku.toUpperCase(),
        ),
      )
    ) {
      throw new CatalogError("DUPLICATE_SLUG");
    }
  }

  return {
    references,
    async list(
      actor: Actor,
      query: ProductQuery,
    ): Promise<CatalogPage<Product>> {
      requirePermission(actor, p.productsRead);
      const search = normalizePersianSearch(query.search.slice(0, 100));
      const rows = snapshot().products.filter(
        (item) =>
          (!query.categoryId || item.categoryId === query.categoryId) &&
          (!query.collectionId ||
            item.collectionIds.includes(query.collectionId)) &&
          (!query.status || item.status === query.status) &&
          (!search ||
            [
              item.name,
              item.slug,
              item.id,
              ...item.variants.map(({ sku }) => sku),
            ].some((value) => normalizePersianSearch(value).includes(search))),
      );
      rows.sort(
        (a, b) =>
          (query.sort === "name"
            ? collator.compare(a.name, b.name)
            : query.sort === "price"
              ? (priceRange(a)?.min ?? Infinity) -
                (priceRange(b)?.min ?? Infinity)
              : (b.updatedAt ?? "").localeCompare(a.updatedAt ?? "")) ||
          a.id.localeCompare(b.id),
      );
      const pageSize =
        catalogPageSizes.find((size) => size === query.pageSize) ?? 10;
      const page = Math.max(
        1,
        Math.min(
          Number.isSafeInteger(query.page) ? query.page : 1,
          Math.ceil(rows.length / pageSize),
        ),
      );
      return {
        items: rows.slice((page - 1) * pageSize, page * pageSize),
        page,
        pageSize,
        total: rows.length,
      };
    },
    async get(actor: Actor, id: string) {
      requirePermission(actor, p.productsRead);
      return findProduct(snapshot(), id);
    },
    async create(actor: Actor, input: ProductGeneral) {
      requirePermission(actor, p.productsCreate);
      const fields = requireValid(generalSchema, input);
      validateGeneral(fields, await references(actor));
      const data = snapshot();
      uniqueSlug(data, fields.slug);
      const time = now();
      const product: Product = {
        ...fields,
        id: `product-local-${data.products.length + 1}`,
        revision: 1,
        status: "draft",
        content: {
          description: "",
          designNote: "",
          specifications: [],
          care: [],
        },
        variants: [],
        price: null,
        media: { primaryId: null, gallery: [] },
        createdAt: time,
        updatedAt: time,
        publishedAt: null,
        archivedAt: null,
      };
      commit({ ...data, products: [...data.products, product] });
      return product;
    },
    async updateGeneral(
      actor: Actor,
      id: string,
      revision: number,
      input: ProductGeneral,
    ) {
      requirePermission(actor, p.productsUpdate);
      const fields = requireValid(generalSchema, input);
      const refs = await references(actor);
      const data = snapshot();
      const row = writable(data, id, revision);
      if (
        row.status === "published" &&
        (row.slug !== fields.slug || row.categoryId !== fields.categoryId)
      )
        throw new CatalogError("SLUG_LOCKED");
      uniqueSlug(data, fields.slug, id);
      validateGeneral(fields, refs, row);
      return writeProduct(data, { ...row, ...fields });
    },
    async updateContent(
      actor: Actor,
      id: string,
      revision: number,
      input: ProductContent,
    ) {
      requirePermission(actor, p.productsUpdate);
      const data = snapshot();
      const row = writable(data, id, revision);
      const content = requireValid(contentSchema, input);
      if (row.status === "published" && !content.description)
        throw new CatalogError("VALIDATION_FAILED");
      return writeProduct(data, { ...row, content });
    },
    async generateVariants(
      actor: Actor,
      id: string,
      revision: number,
      input: VariantInput[],
    ) {
      requirePermission(actor, p.productsUpdate);
      const values = requireValid(z.array(variantInput).min(1).max(100), input);
      const refs = await references(actor);
      const data = snapshot();
      const product = writable(data, id, revision);
      if (product.status !== "draft")
        throw new CatalogError("INVALID_TRANSITION");
      const next = [...product.variants];
      for (const value of values) {
        if (
          !refs.colors.some(
            (row) => row.id === value.colorId && row.status === "active",
          ) ||
          !refs.sizes.some(
            (row) => row.id === value.sizeId && row.status === "active",
          )
        )
          throw new CatalogError("VALIDATION_FAILED");
        if (
          next.some(
            (v) => v.colorId === value.colorId && v.sizeId === value.sizeId,
          )
        )
          throw new CatalogError("INVALID_TRANSITION");
        skuAvailable(data, value.sku);
        if (next.some((v) => v.sku.toUpperCase() === value.sku.toUpperCase()))
          throw new CatalogError("DUPLICATE_SLUG");
        next.push({
          ...value,
          id: `${id}:variant:${next.length + 1}`,
          status: "active",
          price: null,
          createdAt: now(),
          updatedAt: now(),
        });
      }
      if (!guideValid({ ...product, variants: next }, refs))
        throw new CatalogError("VALIDATION_FAILED");
      return writeProduct(data, { ...product, variants: next });
    },
    async updateSku(
      actor: Actor,
      id: string,
      revision: number,
      variantId: string,
      value: string,
    ) {
      requirePermission(actor, p.productsUpdate);
      const sku = requireValid(skuSchema, value);
      const data = snapshot();
      const row = writable(data, id, revision);
      const variant = row.variants.find((v) => v.id === variantId);
      if (!variant) throw new CatalogError("NOT_FOUND");
      if (variant.status === "archived" || row.status !== "draft")
        throw new CatalogError("INVALID_TRANSITION");
      skuAvailable(data, sku, variantId);
      return writeProduct(data, {
        ...row,
        variants: row.variants.map((v) =>
          v.id === variantId ? { ...v, sku, updatedAt: now() } : v,
        ),
      });
    },
    async archiveVariant(
      actor: Actor,
      id: string,
      revision: number,
      variantId: string,
    ) {
      requirePermission(actor, p.productsArchive);
      const data = snapshot();
      const row = writable(data, id, revision);
      const variant = row.variants.find((v) => v.id === variantId);
      if (!variant) throw new CatalogError("NOT_FOUND");
      if (variant.status === "archived" || row.status === "published")
        throw new CatalogError("INVALID_TRANSITION");
      try {
        assertNoStockCommitments(runtime.getStorage(), [variantId]);
      } catch {
        throw new CatalogError("LINKED_PRODUCTS");
      }
      return writeProduct(data, {
        ...row,
        variants: row.variants.map((v) =>
          v.id === variantId
            ? { ...v, status: "archived", updatedAt: now() }
            : v,
        ),
      });
    },
    async setPrice(
      actor: Actor,
      id: string,
      revision: number,
      price: Price | null,
      variantId?: string,
    ) {
      requirePermission(actor, p.productsPriceUpdate);
      const value = requireValid(priceSchema.nullable(), price);
      const data = snapshot();
      const row = writable(data, id, revision);
      if (
        variantId &&
        !row.variants.some((v) => v.id === variantId && v.status === "active")
      )
        throw new CatalogError("NOT_FOUND");
      const next = variantId
        ? {
            ...row,
            variants: row.variants.map((v) =>
              v.id === variantId ? { ...v, price: value, updatedAt: now() } : v,
            ),
          }
        : { ...row, price: value };
      if (
        row.status === "published" &&
        next.variants.some(
          (v) => v.status === "active" && !effectivePrice(next, v),
        )
      )
        throw new CatalogError("VALIDATION_FAILED");
      return writeProduct(data, next);
    },
    async updateGallery(
      actor: Actor,
      id: string,
      revision: number,
      fields: ProductGallery,
    ) {
      requirePermission(actor, p.productsUpdate);
      requirePermission(actor, p.mediaRead);
      const media = requireValid(gallerySchema, fields);
      const data = snapshot();
      const row = writable(data, id, revision);
      if (
        (row.status === "published" && !media.primaryId) ||
        media.gallery.some(
          ({ assetId, colorId }) =>
            !data.media.some(
              (asset) => asset.id === assetId && asset.status === "active",
            ) ||
            (colorId !== null &&
              !row.variants.some(
                (v) => v.colorId === colorId && v.status === "active",
              )),
        )
      )
        throw new CatalogError("VALIDATION_FAILED");
      return writeProduct(data, { ...row, media });
    },
    async checkPublication(actor: Actor, id: string) {
      const refs = await references(actor);
      const data = snapshot();
      return readiness(findProduct(data, id), refs, data);
    },
    async publish(actor: Actor, id: string, revision: number) {
      requirePermission(actor, p.productsPublish);
      const refs = await references(actor);
      const data = snapshot();
      const row = writable(data, id, revision);
      if (row.status !== "draft") throw new CatalogError("INVALID_TRANSITION");
      if (readiness(row, refs, data).some(({ ok, warning }) => !ok && !warning))
        throw new CatalogError("VALIDATION_FAILED");
      return writeProduct(data, {
        ...row,
        status: "published",
        publishedAt: now(),
      });
    },
    async archive(actor: Actor, id: string, revision: number) {
      requirePermission(actor, p.productsArchive);
      const data = snapshot();
      const row = writable(data, id, revision);
      try {
        assertNoStockCommitments(
          runtime.getStorage(),
          row.variants.map(({ id }) => id),
        );
      } catch {
        throw new CatalogError("LINKED_PRODUCTS");
      }
      return writeProduct(data, {
        ...row,
        status: "archived",
        archivedAt: now(),
      });
    },
    async listMedia(actor: Actor, search = "", status?: "active" | "archived") {
      requirePermission(actor, p.mediaRead);
      const term = normalizePersianSearch(search);
      return snapshot()
        .media.filter(
          (item) =>
            (!status || item.status === status) &&
            [item.name, item.alt, item.id].some((value) =>
              normalizePersianSearch(value).includes(term),
            ),
        )
        .map((asset) => ({
          ...asset,
          usageCount: usage(runtime.getStorage(), "media", asset.id),
        }));
    },
    async createMedia(
      actor: Actor,
      fields: {
        name: string;
        alt: string;
        mimeType: string;
        sizeBytes: number;
        width: number;
        height: number;
      },
    ) {
      requirePermission(actor, p.mediaUpload);
      const data = snapshot();
      const input = requireValid(
        mediaSchema.pick({
          name: true,
          alt: true,
          mimeType: true,
          sizeBytes: true,
          width: true,
          height: true,
        }),
        fields,
      );
      if (
        !input.mimeType ||
        !["image/png", "image/jpeg", "image/webp"].includes(input.mimeType) ||
        !input.sizeBytes ||
        input.sizeBytes > 5 * 1024 * 1024 ||
        !input.width ||
        !input.height
      )
        throw new CatalogError("VALIDATION_FAILED");
      const asset = {
        ...input,
        id: `local-media-${data.media.length + 1}`,
        source: "local",
        status: "active",
        revision: 1,
        reference: null,
        createdAt: now(),
        updatedAt: now(),
      } as const;
      commit({ ...data, media: [...data.media, asset] });
      return asset;
    },
    async updateMedia(
      actor: Actor,
      id: string,
      revision: number,
      input: { name: string; alt: string },
    ) {
      requirePermission(actor, p.mediaUpdate);
      const fields = requireValid(
        mediaSchema.pick({ name: true, alt: true }),
        input,
      );
      const data = snapshot();
      const asset = data.media.find((item) => item.id === id);
      if (!asset) throw new CatalogError("NOT_FOUND");
      if (asset.status !== "active")
        throw new CatalogError("INVALID_TRANSITION");
      if (asset.revision !== revision) throw new CatalogError("STALE_REVISION");
      commit({
        ...data,
        media: data.media.map((item) =>
          item.id === id
            ? { ...item, ...fields, revision: revision + 1, updatedAt: now() }
            : item,
        ),
      });
    },
    async archiveMedia(actor: Actor, id: string, revision: number) {
      requirePermission(actor, p.mediaDelete);
      const data = snapshot();
      const asset = data.media.find((item) => item.id === id);
      if (!asset) throw new CatalogError("NOT_FOUND");
      if (asset.status !== "active")
        throw new CatalogError("INVALID_TRANSITION");
      if (asset.revision !== revision) throw new CatalogError("STALE_REVISION");
      if (usage(runtime.getStorage(), "media", id) !== 0)
        throw new CatalogError("LINKED_PRODUCTS");
      commit({
        ...data,
        media: data.media.map((item) =>
          item.id === id
            ? {
                ...item,
                status: "archived",
                revision: revision + 1,
                updatedAt: now(),
              }
            : item,
        ),
      });
    },
    async assignTaxonomyMedia(
      actor: Actor,
      kind: TaxonomyKind,
      id: string,
      assetId: string | null,
    ) {
      requirePermission(
        actor,
        kind === "categories" ? p.categoriesUpdate : p.collectionsUpdate,
      );
      requirePermission(actor, p.mediaRead);
      const target =
        kind === "categories"
          ? await categories.getById(actor, id)
          : await collections.getById(actor, id);
      if (target.status === "archived")
        throw new CatalogError("INVALID_TRANSITION");
      const data = snapshot();
      if (
        assetId &&
        !data.media.some(
          (asset) => asset.id === assetId && asset.status === "active",
        )
      )
        throw new CatalogError("VALIDATION_FAILED");
      data.taxonomyMedia[kind][id] = assetId;
      commit(data);
    },
  };
}

export const products = createProductServices({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
