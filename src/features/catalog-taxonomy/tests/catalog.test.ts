import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveMockPermissions } from "../../auth/authorization/mock-roles";
import { permissions } from "../../auth/authorization/permissions";
import type { AdminIdentity } from "../../auth/types";
import { createCategoryService } from "../../categories/service";
import { createCollectionService } from "../../collections/service";
import {
  type CatalogFields,
  type CatalogQuery,
  type CatalogStatus,
  categorySchema,
  collectionSchema,
} from "../model";

function setup(enabled = true) {
  const values = new Map<string, string>();
  let touched = false;
  const runtime = {
    enabled,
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
    categories: createCategoryService(runtime),
    collections: createCollectionService(runtime),
    runtime,
    values,
    touched: () => touched,
  };
}

const manager: AdminIdentity = {
  id: "manager",
  identifier: "manager",
  displayName: "آزمایشی",
  displayRole: "مدیر",
  accountStatus: "active",
  roleIds: ["administrator"],
  permissions: resolveMockPermissions(["administrator"]),
};
const draftFields: CatalogFields = {
  name: "نمونه",
  slug: "sample",
  description: "توضیحات نمونه",
  sortOrder: 3,
};
function query<S extends CatalogStatus>(
  overrides: Partial<CatalogQuery<S>> = {},
): CatalogQuery<S> {
  return {
    search: "",
    status: "all",
    page: 1,
    pageSize: 10,
    sortBy: "sortOrder",
    sortDirection: "asc",
    ...overrides,
  };
}

test("category validation trims text and requires canonical slug and integer ordering", () => {
  assert.deepEqual(
    categorySchema.parse({ ...draftFields, name: "  هودی آزمایشی  " }).name,
    "هودی آزمایشی",
  );
  for (const patch of [
    { name: "  " },
    { slug: "نمونه" },
    { slug: "Bad--Slug" },
    { sortOrder: 0.5 },
    { sortOrder: -1 },
  ]) {
    assert.equal(
      categorySchema.safeParse({ ...draftFields, ...patch }).success,
      false,
    );
  }
});

test("collection form rejects status and count injection and permits incomplete drafts", () => {
  assert.equal(
    collectionSchema.safeParse({ ...draftFields, description: "" }).success,
    true,
  );
  assert.equal(
    collectionSchema.safeParse({ ...draftFields, status: "published" }).success,
    false,
  );
  assert.equal(
    collectionSchema.safeParse({ ...draftFields, productCount: 0 }).success,
    false,
  );
});

test("fixture projections reflect storefront names, membership and unavailable timestamps", async () => {
  const { categories, collections } = setup();
  const groups = await categories.list(manager, query());
  assert.deepEqual(
    groups.items.map(({ id }) => id),
    ["tees", "hoodies"],
  );
  assert.equal(
    groups.items.reduce((sum, item) => sum + (item.productCount ?? 0), 0),
    12,
  );
  const items = await collections.list(manager, query());
  assert.deepEqual(
    items.items.map(({ id, productCount }) => [id, productCount]),
    [
      ["nature", 8],
      ["art", 5],
      ["cosmos", 3],
    ],
  );
  assert.equal(items.items[0].publishedAt, null);
});

test("service finds Persian spelling variants, slug and filtered status", async () => {
  const { categories, collections } = setup();
  assert.equal(
    (await categories.list(manager, query({ search: "تيشرت ها" }))).items[0]
      .slug,
    "tees",
  );
  assert.equal(
    (await collections.list(manager, query({ search: "COSMOS" }))).items[0]
      .slug,
    "cosmos",
  );
  await collections.create(manager, draftFields);
  assert.equal(
    (await collections.list(manager, query({ status: "draft" }))).total,
    1,
  );
  assert.equal(
    (await collections.list(manager, query({ status: "published" }))).total,
    3,
  );
});

test("adapter sorts deterministically and clamps invalid pagination", async () => {
  const { categories } = setup();
  for (let i = 0; i < 10; i++) {
    await categories.create(manager, {
      ...draftFields,
      slug: `sample-${i}`,
      sortOrder: i + 10,
    });
  }
  const last = await categories.list(
    manager,
    query({ page: 999, sortDirection: "desc" }),
  );
  assert.equal(last.page, 2);
  assert.equal(last.total, 12);
  assert.deepEqual(
    last.items.map(({ slug }) => slug),
    ["hoodies", "tees"],
  );
  const malformed = await categories.list(
    manager,
    query({ page: 1.5, pageSize: 999 }),
  );
  assert.equal(malformed.page, 1);
  assert.equal(malformed.pageSize, 10);
});

test("create and update persist within the same tab, rejecting stale revisions", async () => {
  const { categories, runtime } = setup();
  const created = await categories.create(manager, draftFields);
  assert.equal(created.status, "active");
  assert.equal(created.productCount, 0);
  const restored = createCategoryService(runtime);
  assert.deepEqual(await restored.getById(manager, created.id), created);
  const edited = await restored.update(manager, created.id, created.revision, {
    ...draftFields,
    name: "نام تازه",
  });
  assert.equal(edited.revision, 2);
  assert.equal(edited.name, "نام تازه");
  await assert.rejects(
    categories.update(manager, created.id, created.revision, draftFields),
    { code: "STALE_REVISION" },
  );
});

test("duplicate slugs reserve one namespace per resource even after archive", async () => {
  const { categories, collections } = setup();
  const first = await categories.create(manager, draftFields);
  await assert.rejects(
    categories.create(manager, { ...draftFields, slug: " sample " }),
    { code: "DUPLICATE_SLUG" },
  );
  await categories.archive(manager, first.id, first.revision);
  await assert.rejects(categories.create(manager, draftFields), {
    code: "DUPLICATE_SLUG",
  });
  const firstDraft = await collections.create(manager, draftFields);
  const secondDraft = await collections.create(manager, {
    ...draftFields,
    slug: "sample-two",
  });
  await assert.rejects(
    collections.update(manager, secondDraft.id, secondDraft.revision, {
      ...draftFields,
      slug: firstDraft.slug,
    }),
    { code: "DUPLICATE_SLUG" },
  );
});

test("archive blocks linked rows and rejects repeat or subsequent edits", async () => {
  const { categories, collections } = setup();
  await assert.rejects(categories.archive(manager, "tees", 1), {
    code: "LINKED_PRODUCTS",
  });
  await assert.rejects(collections.archive(manager, "nature", 1), {
    code: "LINKED_PRODUCTS",
  });
  const created = await categories.create(manager, draftFields);
  const archived = await categories.archive(
    manager,
    created.id,
    created.revision,
  );
  assert.equal(archived.status, "archived");
  await assert.rejects(
    categories.archive(manager, archived.id, archived.revision),
    { code: "INVALID_TRANSITION" },
  );
  await assert.rejects(
    categories.update(manager, archived.id, archived.revision, draftFields),
    { code: "INVALID_TRANSITION" },
  );
});

test("publication needs permission, valid draft details and preserves the public slug", async () => {
  const { collections } = setup();
  const editor = {
    ...manager,
    permissions: manager.permissions.filter(
      (permission) => permission !== permissions.collectionsPublish,
    ),
  };
  const draft = await collections.create(editor, {
    ...draftFields,
    description: "",
  });
  await assert.rejects(collections.publish(editor, draft.id, draft.revision), {
    code: "FORBIDDEN",
  });
  await assert.rejects(collections.publish(manager, draft.id, draft.revision), {
    code: "VALIDATION_FAILED",
  });
  const complete = await collections.update(editor, draft.id, draft.revision, {
    ...draftFields,
    slug: "reslugged",
  });
  const publicRow = await collections.publish(
    manager,
    complete.id,
    complete.revision,
  );
  assert.equal(publicRow.status, "published");
  assert.equal(publicRow.publishedAt, "2026-12-16T08:00:00.000Z");
  await assert.rejects(
    collections.publish(manager, publicRow.id, publicRow.revision),
    { code: "INVALID_TRANSITION" },
  );
  await assert.rejects(
    collections.update(editor, publicRow.id, publicRow.revision, draftFields),
    { code: "SLUG_LOCKED" },
  );
  await assert.rejects(
    collections.update(editor, publicRow.id, publicRow.revision, {
      ...complete,
      slug: complete.slug,
    }),
    { code: "VALIDATION_FAILED" },
  );
  await assert.rejects(
    collections.update(editor, publicRow.id, publicRow.revision, {
      ...draftFields,
      slug: complete.slug,
      description: "",
    }),
    { code: "VALIDATION_FAILED" },
  );
  const archived = await collections.archive(
    manager,
    publicRow.id,
    publicRow.revision,
  );
  assert.equal(archived.publishedAt, publicRow.publishedAt);
});

test("operations fail closed before using storage for missing, disabled or restricted identities", async () => {
  const mock = setup();
  const restricted = {
    ...manager,
    permissions: resolveMockPermissions(["inventory_manager"]),
  };
  await assert.rejects(mock.categories.list(restricted, query()), {
    code: "FORBIDDEN",
  });
  await assert.rejects(mock.categories.create(null, draftFields), {
    code: "FORBIDDEN",
  });
  await assert.rejects(
    mock.collections.create(
      { ...manager, accountStatus: "disabled" },
      draftFields,
    ),
    { code: "FORBIDDEN" },
  );
  assert.equal(mock.touched(), false);
  const production = setup(false);
  await assert.rejects(production.collections.list(manager, query()), {
    code: "UNAVAILABLE",
  });
  assert.equal(production.touched(), false);
});

test("unreadable persisted catalogs fail closed without silently resetting data", async () => {
  const mock = setup();
  mock.values.set("kaia-admin:categories:v1", "{");
  await assert.rejects(mock.categories.list(manager, query()), {
    code: "UNAVAILABLE",
  });
  assert.equal(mock.values.get("kaia-admin:categories:v1"), "{");
});
