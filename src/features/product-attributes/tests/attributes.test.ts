import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import type { AdminIdentity } from "../../auth/types";
import { createCategoryService } from "../../categories/service";
import {
  colorFields,
  type GuideFields,
  guideFields,
  parseLocalizedMeasurement,
  sizeFields,
} from "../model";
import { type AttributeQuery, createAttributeServices } from "../service";

const actor: AdminIdentity = {
  id: "manager",
  identifier: "manager",
  displayName: "آزمایشی",
  displayRole: "مدیر",
  accountStatus: "active",
  roleIds: ["administrator"],
  permissions: resolveMockPermissions(["administrator"]),
};
const query: AttributeQuery = {
  search: "",
  page: 1,
  pageSize: 10,
  status: "all",
  sortBy: "sortOrder",
  sortDirection: "asc",
};
const color = {
  name: "آبی آزمایشی",
  slug: "demo-blue",
  hexCode: "#aabbcc",
  sortOrder: 6,
};
const size = {
  displayName: "سایز آزمایشی",
  code: "local",
  description: "",
  sortOrder: 0,
};
const guide: GuideFields = {
  name: "نمونه",
  description: "",
  compatibleCategoryIds: ["tees"],
  measurementUnit: "cm",
  measurementBasis: "garment",
  measurements: [
    { id: "m-chest", key: "chest", label: "عرض سینه", sortOrder: 0 },
    { id: "m-length", key: "length", label: "قد لباس", sortOrder: 1 },
  ],
  rows: [{ sizeId: "M", values: { "m-chest": 50.25, "m-length": 60 } }],
  measurementInstructions: "",
};

function setup(guideUsage?: () => number | null, enabled = true) {
  const values = new Map<string, string>();
  let touched = false;
  const runtime = {
    enabled,
    guideUsage,
    getStorage: () => {
      touched = true;
      return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => {
          values.set(key, value);
        },
      };
    },
    now: () => new Date("2026-12-16T08:00:00Z"),
  };
  return {
    ...createAttributeServices(runtime),
    runtime,
    touched: () => touched,
  };
}

test("color validates and normalizes six-character HEX without requiring color uniqueness", async () => {
  assert.equal(colorFields.parse(color).hexCode, "#AABBCC");
  for (const hexCode of ["#abc", "#fff0000", "FFFF00", "#123abz", "white"]) {
    assert.equal(colorFields.safeParse({ ...color, hexCode }).success, false);
  }
  const { colors } = setup();
  const first = await colors.create(actor, color);
  const second = await colors.create(actor, { ...color, slug: "other-blue" });
  assert.equal(first.hexCode, second.hexCode);
  await assert.rejects(
    colors.create(actor, { ...color, slug: " demo-blue " }),
    { code: "DUPLICATE_SLUG" },
  );
});

test("mock projections preserve storefront identities and support Persian and HEX search", async () => {
  const { colors, sizes } = setup();
  assert.equal((await colors.list(actor, query)).total, 5);
  assert.deepEqual(
    (await sizes.list(actor, query)).items.map(({ code }) => code),
    ["S", "M", "L", "XL"],
  );
  assert.equal(
    (await colors.list(actor, { ...query, search: "سفيد استخواني" })).items[0]
      .id,
    "bone",
  );
  assert.equal(
    (await colors.list(actor, { ...query, search: "#232221" })).items[0].id,
    "black",
  );
});

test("size normalizes code, rejects duplicates, and sorts numerically by display order", async () => {
  assert.equal(sizeFields.parse(size).code, "LOCAL");
  const { sizes } = setup();
  const created = await sizes.create(actor, { ...size, sortOrder: 5 });
  await assert.rejects(sizes.create(actor, { ...size, code: " local " }), {
    code: "DUPLICATE_SLUG",
  });
  const updated = await sizes.update(actor, created.id, created.revision, {
    ...size,
    sortOrder: 0,
    code: "A-LOCAL",
  });
  assert.equal(updated.code, "A-LOCAL");
  assert.ok(
    (await sizes.list(actor, query)).items.findIndex(
      ({ id }) => id === created.id,
    ) < 2,
  );
});

test("storefront variant dependencies block archive and identifier changes", async () => {
  const { colors, sizes } = setup();
  await assert.rejects(colors.archive(actor, "black", 1), {
    code: "LINKED_PRODUCTS",
  });
  await assert.rejects(sizes.archive(actor, "S", 1), {
    code: "LINKED_PRODUCTS",
  });
  await assert.rejects(colors.update(actor, "black", 1, color), {
    code: "LINKED_PRODUCTS",
  });
  await assert.rejects(sizes.update(actor, "S", 1, size), {
    code: "LINKED_PRODUCTS",
  });
});

test("guide rejects duplicate rows, keys and IDs and missing required measurements", () => {
  assert.equal(
    guideFields.safeParse({ ...guide, rows: [...guide.rows, ...guide.rows] })
      .success,
    false,
  );
  assert.equal(
    guideFields.safeParse({
      ...guide,
      measurements: [
        guide.measurements[0],
        { ...guide.measurements[1], key: "chest" },
      ],
    }).success,
    false,
  );
  assert.equal(
    guideFields.safeParse({
      ...guide,
      measurements: [
        guide.measurements[0],
        { ...guide.measurements[1], id: "m-chest" },
      ],
    }).success,
    false,
  );
  assert.equal(
    guideFields.safeParse({
      ...guide,
      rows: [{ sizeId: "M", values: { "m-chest": 44 } }],
    }).success,
    false,
  );
});

test("measurement parser accepts Persian and Latin decimal digits but preserves blank as missing", () => {
  assert.equal(parseLocalizedMeasurement(" ۵۰٫۲۵ "), 50.25);
  assert.equal(parseLocalizedMeasurement("٦٠.٥"), 60.5);
  assert.equal(parseLocalizedMeasurement(""), undefined);
  assert.equal(parseLocalizedMeasurement("۵۰٬۲۵"), undefined);
  for (const value of [0, -12, Infinity, NaN, 1.234]) {
    assert.equal(
      guideFields.safeParse({
        ...guide,
        rows: [{ sizeId: "M", values: { "m-chest": value, "m-length": 60 } }],
      }).success,
      false,
    );
  }
});

test("renaming and reordering a measurement preserves keyed values and rejects reassigned IDs", async () => {
  const { guides } = setup();
  const created = await guides.create(actor, guide);
  const edited = {
    ...guide,
    measurements: [
      { ...guide.measurements[0], label: "سینه", sortOrder: 2 },
      { ...guide.measurements[1], sortOrder: 0 },
    ],
  };
  const saved = await guides.update(
    actor,
    created.id,
    created.revision,
    edited,
  );
  assert.equal(saved.rows[0].values["m-chest"], 50.25);
  assert.equal(saved.rows[0].values["m-length"], 60);
  await assert.rejects(
    guides.update(actor, saved.id, saved.revision, {
      ...edited,
      measurements: [
        { ...edited.measurements[0], id: "another" },
        edited.measurements[1],
      ],
      rows: [{ sizeId: "M", values: { another: 50.25, "m-length": 60 } }],
    }),
    { code: "VALIDATION_FAILED" },
  );
});

test("guide validates category compatibility and rejects missing or archived references", async () => {
  assert.equal(
    guideFields.safeParse({ ...guide, compatibleCategoryIds: [] }).success,
    true,
  );
  const { guides, sizes, runtime } = setup();
  await assert.rejects(
    guides.create(actor, { ...guide, compatibleCategoryIds: ["unknown"] }),
    { code: "VALIDATION_FAILED" },
  );
  await assert.rejects(
    guides.create(actor, {
      ...guide,
      rows: [{ ...guide.rows[0], sizeId: "unknown" }],
    }),
    { code: "VALIDATION_FAILED" },
  );
  const categories = createCategoryService(runtime);
  const category = await categories.create(actor, {
    name: "آزمایشی",
    slug: "test-category",
    description: "",
    sortOrder: 0,
  });
  await categories.archive(actor, category.id, category.revision);
  await assert.rejects(
    guides.create(actor, { ...guide, compatibleCategoryIds: [category.id] }),
    { code: "VALIDATION_FAILED" },
  );
  const localSize = await sizes.create(actor, size);
  await sizes.archive(actor, localSize.id, localSize.revision);
  await assert.rejects(
    guides.create(actor, {
      ...guide,
      rows: [{ ...guide.rows[0], sizeId: localSize.id }],
    }),
    { code: "VALIDATION_FAILED" },
  );
});

test("size guide references count as dependencies even after archive", async () => {
  const { guides, sizes } = setup();
  const local = await sizes.create(actor, size);
  const created = await guides.create(actor, {
    ...guide,
    rows: [{ ...guide.rows[0], sizeId: local.id }],
  });
  await guides.archive(actor, created.id, created.revision);
  assert.equal((await sizes.getById(actor, local.id)).usageCount, 1);
  await assert.rejects(sizes.archive(actor, local.id, local.revision), {
    code: "LINKED_PRODUCTS",
  });
});

test("positive and unknown guide dependencies deny both edits and archive", async () => {
  for (const usageCount of [1, null]) {
    const { guides } = setup(() => usageCount);
    const created = await guides.create(actor, guide);
    await assert.rejects(
      guides.update(actor, created.id, created.revision, guide),
      { code: "LINKED_PRODUCTS" },
    );
    await assert.rejects(guides.archive(actor, created.id, created.revision), {
      code: "LINKED_PRODUCTS",
    });
  }
});

test("storage persists guide data, retains immutable IDs and enforces revision conflicts", async () => {
  const { guides, runtime } = setup();
  const saved = await guides.create(actor, guide);
  const restored = createAttributeServices(runtime).guides;
  assert.deepEqual(await restored.getById(actor, saved.id), saved);
  assert.equal(
    (await restored.list(actor, { ...query, categoryId: "hoodies" })).total,
    0,
  );
  assert.equal(
    (await restored.list(actor, { ...query, categoryId: "tees" })).total,
    1,
  );
  const changed = await restored.update(actor, saved.id, saved.revision, {
    ...guide,
    name: "تازه",
  });
  assert.equal(changed.id, saved.id);
  await assert.rejects(guides.archive(actor, saved.id, saved.revision), {
    code: "STALE_REVISION",
  });
});

test("restricted accounts and disabled adapter cannot touch mock CRUD persistence", async () => {
  const mock = setup();
  const restricted = {
    ...actor,
    permissions: resolveMockPermissions(["inventory_manager"]),
  };
  await assert.rejects(mock.colors.create(restricted, color), {
    code: "FORBIDDEN",
  });
  await assert.rejects(mock.sizes.archive(restricted, "S", 1), {
    code: "FORBIDDEN",
  });
  await assert.rejects(mock.guides.create(restricted, guide), {
    code: "FORBIDDEN",
  });
  const production = setup(undefined, false);
  await assert.rejects(production.colors.list(actor, query), {
    code: "UNAVAILABLE",
  });
  assert.equal(mock.touched(), false);
  assert.equal(production.touched(), false);
});
