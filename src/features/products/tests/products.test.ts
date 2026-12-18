import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import type { AdminIdentity } from "../../auth/types";
import { createCategoryService } from "../../categories/service";
import { createCollectionService } from "../../collections/service";
import { imageSignature } from "../../media/local-preview";
import { createAttributeServices } from "../../product-attributes/service";
import {
  effectivePrice,
  type ProductGeneral,
  priceRange,
  priceSchema,
} from "../model";
import { createProductServices, type ProductQuery } from "../service";

const actor: AdminIdentity = {
  id: "owner",
  identifier: "owner",
  displayName: "آزمایشی",
  displayRole: "مالک",
  accountStatus: "active",
  roleIds: ["owner"],
  permissions: resolveMockPermissions(["owner"]),
};
const manager = {
  ...actor,
  permissions: resolveMockPermissions(["administrator"]),
};
const inventory = {
  ...actor,
  permissions: resolveMockPermissions(["inventory_manager"]),
};
const fields: ProductGeneral = {
  name: "تیشرت آزمایشی",
  slug: "demo-product",
  categoryId: "tees",
  collectionIds: ["nature"],
  sizeGuideId: null,
};
const query: ProductQuery = {
  search: "",
  page: 1,
  pageSize: 10,
  sort: "updatedAt",
};
const content = {
  description: "شرح معتبر",
  designNote: "داستان طرح",
  specifications: [{ label: "جنس", value: "پنبه" }],
  care: ["شستشوی سرد"],
};

function setup(enabled = true) {
  const values = new Map<string, string>();
  let touched = false;
  const runtime = {
    enabled,
    now: () => new Date("2026-12-16T08:00:00Z"),
    getStorage: () => {
      touched = true;
      return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => {
          values.set(key, value);
        },
      };
    },
  };
  return {
    api: createProductServices(runtime),
    runtime,
    touched: () => touched,
  };
}

test("reference products retain identifiers, linked classifications and searchable SKU", async () => {
  const { api } = setup();
  assert.equal((await api.list(actor, query)).total, 12);
  assert.equal(
    (await api.list(actor, { ...query, search: "kaia-moonrise-black-s" }))
      .items[0].id,
    "moonrise",
  );
  const grouped = await api.list(actor, {
    ...query,
    categoryId: "tees",
    collectionId: "nature",
  });
  assert.ok(grouped.total > 0);
  assert.ok(
    grouped.items.every(
      (p) => p.categoryId === "tees" && p.collectionIds.includes("nature"),
    ),
  );
  assert.equal(
    (await api.list(actor, { ...query, page: 100, sort: "name" })).page,
    2,
  );
});

test("draft creation enforces unique slug, valid classifications and field authority", async () => {
  const { api } = setup();
  const draft = await api.create(manager, fields);
  assert.equal(draft.status, "draft");
  assert.notEqual(draft.id, draft.slug);
  for (const [invalid, code] of [
    [{ ...fields, slug: "moonrise" }, "DUPLICATE_SLUG"],
    [{ ...fields, categoryId: "unknown" }, "VALIDATION_FAILED"],
    [{ ...fields, collectionIds: ["nature", "nature"] }, "VALIDATION_FAILED"],
    [{ ...fields, collectionIds: ["unknown"] }, "VALIDATION_FAILED"],
    [{ ...fields, status: "published" }, "VALIDATION_FAILED"],
  ] as const) {
    await assert.rejects(api.create(manager, invalid as ProductGeneral), {
      code,
    });
  }
  await assert.rejects(api.create(inventory, fields), { code: "FORBIDDEN" });
});

test("variant generation is atomic and keeps stable combinations and globally reserved SKU", async () => {
  const { api } = setup();
  const draft = await api.create(manager, fields);
  const a = { colorId: "black", sizeId: "S", sku: " DRAFT-1 " };
  const b = { colorId: "black", sizeId: "M", sku: "kaia-moonrise-black-s" };
  await assert.rejects(
    api.generateVariants(manager, draft.id, draft.revision, [a, b]),
    { code: "DUPLICATE_SLUG" },
  );
  assert.equal((await api.get(manager, draft.id)).variants.length, 0);
  await assert.rejects(
    api.generateVariants(manager, draft.id, draft.revision, [
      a,
      { ...a, sku: "other" },
    ]),
    { code: "INVALID_TRANSITION" },
  );
  await assert.rejects(
    api.generateVariants(manager, draft.id, draft.revision, [
      { ...a, sizeId: "XS" },
    ]),
    { code: "VALIDATION_FAILED" },
  );
  await assert.rejects(
    api.generateVariants(inventory, draft.id, draft.revision, [a]),
    { code: "FORBIDDEN" },
  );
  const first = await api.generateVariants(manager, draft.id, draft.revision, [
    a,
  ]);
  const second = await api.generateVariants(manager, first.id, first.revision, [
    { ...b, sku: "DRAFT-2" },
  ]);
  assert.deepEqual(second.variants[0], first.variants[0]);
  const updated = await api.updateSku(
    manager,
    first.id,
    second.revision,
    first.variants[0].id,
    "DRAFT-3",
  );
  assert.equal(updated.variants[0].id, first.variants[0].id);
  await assert.rejects(
    api.archiveVariant(
      manager,
      updated.id,
      first.revision,
      updated.variants[0].id,
    ),
    { code: "STALE_REVISION" },
  );
});

test("archived attributes and incompatible size guides cannot be added", async () => {
  const { api, runtime } = setup();
  const attributes = createAttributeServices(runtime);
  const color = await attributes.colors.create(actor, {
    name: "تست",
    slug: "demo",
    hexCode: "#232221",
    sortOrder: 0,
  });
  await attributes.colors.archive(actor, color.id, color.revision);
  const guide = await attributes.guides.create(actor, {
    name: "راهنما",
    description: "",
    compatibleCategoryIds: ["hoodies"],
    measurementUnit: "cm",
    measurementBasis: "garment",
    measurements: [{ id: "chest", key: "chest", label: "عرض", sortOrder: 0 }],
    rows: [{ sizeId: "S", values: { chest: 40 } }],
    measurementInstructions: "",
  });
  await assert.rejects(
    api.create(actor, { ...fields, sizeGuideId: guide.id }),
    { code: "VALIDATION_FAILED" },
  );
  const draft = await api.create(actor, fields);
  await assert.rejects(
    api.generateVariants(actor, draft.id, 1, [
      { colorId: color.id, sizeId: "S", sku: "test" },
    ]),
    { code: "VALIDATION_FAILED" },
  );
});

test("pricing uses safe integer TOMAN and whole-object variant overrides", async () => {
  const { api } = setup();
  const draft = await api.create(manager, fields);
  assert.equal(priceRange(draft), null);
  for (const amount of [0, -1, 1.5, Infinity, Number.MAX_SAFE_INTEGER + 1])
    assert.equal(
      priceSchema.safeParse({ amount, compareAt: null }).success,
      false,
    );
  assert.equal(
    priceSchema.safeParse({ amount: Number.MAX_SAFE_INTEGER, compareAt: null })
      .success,
    true,
  );
  assert.equal(
    priceSchema.safeParse({ amount: 10, compareAt: 10 }).success,
    false,
  );
  await assert.rejects(
    api.setPrice(manager, draft.id, 1, { amount: 100, compareAt: null }),
    { code: "FORBIDDEN" },
  );
  const variants = await api.generateVariants(actor, draft.id, 1, [
    { colorId: "black", sizeId: "S", sku: "one" },
    { colorId: "black", sizeId: "M", sku: "two" },
  ]);
  const base = await api.setPrice(actor, variants.id, variants.revision, {
    amount: 100,
    compareAt: 180,
  });
  const updated = await api.setPrice(
    actor,
    base.id,
    base.revision,
    { amount: 200, compareAt: null },
    base.variants[0].id,
  );
  assert.deepEqual(effectivePrice(updated, updated.variants[0]), {
    amount: 200,
    compareAt: null,
  });
  assert.deepEqual(priceRange(updated), { min: 100, max: 200 });
});

test("media validates metadata, preserves ordered gallery and blocks shared archive", async () => {
  const { api } = setup();
  assert.equal(
    imageSignature(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])),
    "image/png",
  );
  assert.equal(imageSignature(new TextEncoder().encode("<svg>")), null);
  await assert.rejects(
    api.createMedia(actor, {
      name: "fake.svg",
      alt: "نمونه",
      mimeType: "image/svg+xml",
      sizeBytes: 1024,
      width: 10,
      height: 10,
    }),
    { code: "VALIDATION_FAILED" },
  );
  const image = await api.createMedia(actor, {
    name: "example.png",
    alt: "نمونه",
    mimeType: "image/png",
    sizeBytes: 1024,
    width: 10,
    height: 10,
  });
  const draft = await api.create(actor, fields);
  const asset = (await api.listMedia(actor)).find(
    (item) => item.source === "handoff",
  );
  assert.ok(asset);
  const primary = { assetId: image.id, alt: null, colorId: null };
  const second = { assetId: asset.id, alt: null, colorId: null };
  await assert.rejects(
    api.updateGallery(actor, draft.id, 1, {
      primaryId: "bad",
      gallery: [primary],
    }),
    { code: "VALIDATION_FAILED" },
  );
  const saved = await api.updateGallery(actor, draft.id, 1, {
    primaryId: image.id,
    gallery: [second, primary],
  });
  assert.deepEqual(saved.media.gallery, [second, primary]);
  await assert.rejects(api.archiveMedia(actor, image.id, image.revision), {
    code: "LINKED_PRODUCTS",
  });
  await api.updateGallery(actor, draft.id, saved.revision, {
    primaryId: asset.id,
    gallery: [second],
  });
  await api.assignTaxonomyMedia(actor, "categories", "tees", image.id);
  await assert.rejects(api.archiveMedia(actor, image.id, image.revision), {
    code: "LINKED_PRODUCTS",
  });
  await api.assignTaxonomyMedia(actor, "categories", "tees", null);
  await api.archiveMedia(actor, image.id, image.revision);
  assert.equal(
    (await api.listMedia(actor, "", "archived")).find(
      (item) => item.id === image.id,
    )?.status,
    "archived",
  );
});

test("publication is permission checked and archive preserves cross-feature usage and historical IDs", async () => {
  const { api, runtime } = setup();
  const categories = createCategoryService(runtime);
  const collections = createCollectionService(runtime);
  const attributes = createAttributeServices(runtime);
  const tee = await categories.getById(actor, "tees");
  const nature = await collections.getById(actor, "nature");
  const black = await attributes.colors.getById(actor, "black");
  const draft = await api.create(actor, fields);
  await assert.rejects(api.publish(actor, draft.id, 1), {
    code: "VALIDATION_FAILED",
  });
  await assert.rejects(api.publish(inventory, draft.id, 1), {
    code: "FORBIDDEN",
  });
  const described = await api.updateContent(actor, draft.id, 1, content);
  const variant = await api.generateVariants(
    actor,
    draft.id,
    described.revision,
    [{ colorId: "black", sizeId: "S", sku: "PUBLISH-1" }],
  );
  const priced = await api.setPrice(actor, draft.id, variant.revision, {
    amount: 100,
    compareAt: null,
  });
  const [asset] = await api.listMedia(actor);
  const ready = await api.updateGallery(actor, draft.id, priced.revision, {
    primaryId: asset.id,
    gallery: [{ assetId: asset.id, alt: null, colorId: null }],
  });
  const published = await api.publish(actor, draft.id, ready.revision);
  assert.equal(published.status, "published");
  await assert.rejects(api.publish(actor, draft.id, published.revision), {
    code: "INVALID_TRANSITION",
  });
  await assert.rejects(
    api.updateGeneral(actor, draft.id, published.revision, {
      ...fields,
      slug: "change",
    }),
    { code: "SLUG_LOCKED" },
  );
  const archived = await api.archive(actor, draft.id, published.revision);
  assert.deepEqual(archived.variants, published.variants);
  assert.deepEqual(archived.media, published.media);
  assert.equal(
    (await categories.getById(actor, "tees")).productCount,
    (tee.productCount ?? 0) + 1,
  );
  assert.equal(
    (await collections.getById(actor, "nature")).productCount,
    (nature.productCount ?? 0) + 1,
  );
  assert.equal(
    (await attributes.colors.getById(actor, "black")).usageCount,
    (black.usageCount ?? 0) + 1,
  );
  assert.equal(
    (await createProductServices(runtime).get(actor, draft.id)).status,
    "archived",
  );
});

test("production rejects mock services before accessing storage", async () => {
  const { api, touched } = setup(false);
  await assert.rejects(api.list(actor, query), { code: "UNAVAILABLE" });
  await assert.rejects(api.create(actor, fields), { code: "UNAVAILABLE" });
  assert.equal(touched(), false);
});
