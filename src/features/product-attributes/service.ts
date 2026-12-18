import { z } from "zod";
import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import {
  type Permission,
  permissions,
} from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { CatalogError } from "../catalog-taxonomy/mock-store";
import {
  type CatalogPage,
  type CatalogQuery,
  type Category,
  catalogPageSizes,
} from "../catalog-taxonomy/model";
import { createCategoryService } from "../categories/service";
import { usage } from "../products/snapshot";
import {
  type AttributeStatus,
  type Color,
  type ColorFields,
  colorFields,
  colorRecord,
  type GuideFields,
  guideFields,
  guideRecord,
  type Size,
  type SizeFields,
  type SizeGuide,
  sizeFields,
  sizeRecord,
} from "./model";
import { storefrontColors, storefrontSizes } from "./storefront-reference";

export const attributePermissions = {
  read: permissions.attributesRead,
  create: permissions.attributesCreate,
  update: permissions.attributesUpdate,
  archive: permissions.attributesArchive,
};

export type AttributeQuery = CatalogQuery<AttributeStatus> & {
  categoryId?: string;
};
type Actor = AdminIdentity | null;
type Metadata = Pick<
  Color,
  "id" | "status" | "revision" | "createdAt" | "updatedAt"
>;
type Used = { usageCount: number | null };
type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;
type Runtime = {
  enabled: boolean;
  getStorage: () => Storage;
  now?: () => Date;
  guideUsage?: (id: string) => number | null;
};

export interface AttributeService<Fields, Row> {
  list(actor: Actor, query: AttributeQuery): Promise<CatalogPage<Row>>;
  getById(actor: Actor, id: string): Promise<Row>;
  create(actor: Actor, fields: Fields): Promise<Row>;
  update(
    actor: Actor,
    id: string,
    revision: number,
    fields: Fields,
  ): Promise<Row>;
  archive(actor: Actor, id: string, revision: number): Promise<Row>;
}

export type ColorService = AttributeService<ColorFields, Color>;
export type SizeService = AttributeService<SizeFields, Size>;
export type SizeGuideService = AttributeService<GuideFields, SizeGuide>;

const collator = new Intl.Collator("fa", { numeric: true });

function pageOf<T extends Metadata>(
  rows: T[],
  query: AttributeQuery,
  describe: (row: T) => {
    name: string;
    searchable: string[];
    sortOrder: number;
    categories?: string[];
  },
): CatalogPage<T> {
  const term = normalizePersianSearch(query.search.slice(0, 100));
  const matches = rows
    .map((row) => ({ row, ...describe(row) }))
    .filter(
      ({ row, searchable, categories }) =>
        (query.status === "all" || row.status === query.status) &&
        (!query.categoryId || categories?.includes(query.categoryId)) &&
        (!term ||
          searchable.some((value) =>
            normalizePersianSearch(value).includes(term),
          )),
    );
  matches.sort((a, b) => {
    const difference =
      query.sortBy === "name"
        ? collator.compare(a.name, b.name)
        : query.sortBy === "updatedAt"
          ? collator.compare(a.row.updatedAt ?? "", b.row.updatedAt ?? "")
          : a.sortOrder - b.sortOrder;
    return (
      difference * (query.sortDirection === "desc" ? -1 : 1) ||
      collator.compare(a.row.id, b.row.id)
    );
  });
  const pageSize =
    catalogPageSizes.find((size) => size === query.pageSize) ?? 10;
  const page = Math.max(
    1,
    Math.min(
      Number.isSafeInteger(query.page) ? query.page : 1,
      Math.ceil(matches.length / pageSize),
    ),
  );
  return {
    items: matches
      .slice((page - 1) * pageSize, page * pageSize)
      .map(({ row }) => row),
    total: matches.length,
    page,
    pageSize,
  };
}

const seedMetadata = {
  status: "active",
  revision: 1,
  createdAt: null,
  updatedAt: null,
} as const;

export function createAttributeServices(runtime: Runtime) {
  const categoryService = createCategoryService(runtime);

  function authorize(actor: Actor, permission: Permission) {
    if (!runtime.enabled) throw new CatalogError("UNAVAILABLE");
    if (!hasPermission(actor, permission)) throw new CatalogError("FORBIDDEN");
  }

  function store<T extends Metadata>(
    key: string,
    schema: z.ZodType<T>,
    seeds: readonly T[],
  ) {
    const storageKey = `kaia-admin:${key}:v1`;
    const listSchema = z.array(schema);
    return {
      read(): T[] {
        try {
          const raw = runtime.getStorage().getItem(storageKey);
          return raw === null
            ? listSchema.parse(seeds)
            : listSchema.parse(JSON.parse(raw));
        } catch {
          throw new CatalogError("UNAVAILABLE");
        }
      },
      write(rows: T[]) {
        try {
          runtime.getStorage().setItem(storageKey, JSON.stringify(rows));
        } catch {
          throw new CatalogError("UNAVAILABLE");
        }
      },
    };
  }

  const colorData = store(
    "colors",
    colorRecord,
    storefrontColors.map(({ usageCount: _usageCount, ...fields }) => ({
      ...fields,
      ...seedMetadata,
    })),
  );
  const sizeData = store(
    "sizes",
    sizeRecord,
    storefrontSizes.map(({ usageCount: _usageCount, ...fields }) => ({
      ...fields,
      ...seedMetadata,
    })),
  );
  const guideData = store("size-guides", guideRecord, []);
  const withColorUsage = (row: z.infer<typeof colorRecord>): Color => ({
    ...row,
    usageCount: usage(runtime.getStorage(), "color", row.id),
  });
  const withSizeUsage = (
    row: z.infer<typeof sizeRecord>,
    guides: ReturnType<typeof guideData.read>,
  ): Size => {
    const variants = usage(runtime.getStorage(), "size", row.id);
    return {
      ...row,
      usageCount:
        variants === null
          ? null
          : variants +
            guides.filter((guide) =>
              guide.rows.some(({ sizeId }) => sizeId === row.id),
            ).length,
    };
  };
  const withGuideUsage = (row: z.infer<typeof guideRecord>): SizeGuide => ({
    ...row,
    usageCount: runtime.guideUsage
      ? runtime.guideUsage(row.id)
      : usage(runtime.getStorage(), "guide", row.id),
  });

  function catalog<Fields, Row extends Metadata, View extends Row & Used>(
    prefix: string,
    data: ReturnType<typeof store<Row>>,
    schema: z.ZodType<Fields>,
    project: (row: Row) => View,
    describe: Parameters<typeof pageOf<View>>[2],
    keyOf: ((row: Fields) => string) | undefined,
    assemble: (fields: Fields, meta: Metadata) => Row,
    validateReferences?: (actor: Actor, input: Fields) => Promise<void>,
    blockSharedEdits = false,
    checkUpdate?: (previous: Row, fields: Fields) => void,
  ): AttributeService<Fields, View> {
    function entity(rows: Row[], id: string) {
      const row = rows.find((row) => row.id === id);
      if (!row) throw new CatalogError("NOT_FOUND");
      return row;
    }
    function writable(rows: Row[], id: string, revision: number) {
      const row = entity(rows, id);
      if (row.revision !== revision) throw new CatalogError("STALE_REVISION");
      if (row.status !== "active") throw new CatalogError("INVALID_TRANSITION");
      return row;
    }
    function validate(input: Fields) {
      const result = schema.safeParse(input);
      if (!result.success) throw new CatalogError("VALIDATION_FAILED");
      return result.data;
    }
    function unique(rows: Row[], fields: Fields, except?: string) {
      if (
        keyOf &&
        rows.some(
          (row) =>
            row.id !== except &&
            keyOf(schema.parse(stripMetadata(row))) === keyOf(fields),
        )
      ) {
        throw new CatalogError("DUPLICATE_SLUG");
      }
    }
    const now = () => (runtime.now?.() ?? new Date()).toISOString();

    return {
      async list(actor, query) {
        authorize(actor, attributePermissions.read);
        return pageOf(data.read().map(project), query, describe);
      },
      async getById(actor, id) {
        authorize(actor, attributePermissions.read);
        return project(entity(data.read(), id));
      },
      async create(actor, input) {
        authorize(actor, attributePermissions.create);
        const fields = validate(input);
        if (validateReferences) await validateReferences(actor, fields);
        const rows = data.read();
        unique(rows, fields);
        const time = now();
        const result = assemble(fields, {
          id: `${prefix}-${rows.length + 1}`,
          status: "active",
          revision: 1,
          createdAt: time,
          updatedAt: time,
        });
        data.write([...rows, result]);
        return project(result);
      },
      async update(actor, id, revision, input) {
        authorize(actor, attributePermissions.update);
        const fields = validate(input);
        if (validateReferences) await validateReferences(actor, fields);
        const rows = data.read();
        const row = writable(rows, id, revision);
        const previous = project(row);
        if (
          previous.usageCount !== 0 &&
          (blockSharedEdits ||
            (keyOf &&
              keyOf(schema.parse(stripMetadata(row))) !== keyOf(fields)))
        ) {
          throw new CatalogError("LINKED_PRODUCTS");
        }
        checkUpdate?.(row, fields);
        unique(rows, fields, id);
        const result = assemble(fields, {
          id,
          status: row.status,
          revision: revision + 1,
          createdAt: row.createdAt,
          updatedAt: now(),
        });
        data.write(rows.map((item) => (item.id === id ? result : item)));
        return project(result);
      },
      async archive(actor, id, revision) {
        authorize(actor, attributePermissions.archive);
        const rows = data.read();
        const row = writable(rows, id, revision);
        if (project(row).usageCount !== 0)
          throw new CatalogError("LINKED_PRODUCTS");
        const result = {
          ...row,
          status: "archived" as const,
          updatedAt: now(),
          revision: revision + 1,
        };
        data.write(rows.map((item) => (item.id === id ? result : item)));
        return project(result);
      },
    };
  }

  const colors: ColorService = catalog(
    "color",
    colorData,
    colorFields,
    withColorUsage,
    (row) => ({
      name: row.name,
      searchable: [row.name, row.slug, row.hexCode],
      sortOrder: row.sortOrder,
    }),
    ({ slug }) => slug,
    (fields, meta) => ({ ...fields, ...meta }),
  );
  const sizes: SizeService = catalog(
    "size",
    sizeData,
    sizeFields,
    (row) => withSizeUsage(row, guideData.read()),
    (row) => ({
      name: row.displayName,
      searchable: [row.displayName, row.code],
      sortOrder: row.sortOrder,
    }),
    ({ code }) => code,
    (fields, meta) => ({ ...fields, ...meta }),
  );
  const guides: SizeGuideService = catalog(
    "guide",
    guideData,
    guideFields,
    withGuideUsage,
    (row) => ({
      name: row.name,
      searchable: [row.name],
      sortOrder: 0,
      categories: row.compatibleCategoryIds,
    }),
    undefined,
    (fields, meta) => ({ ...fields, ...meta }),
    async (actor, input) => {
      const categories = await Promise.all(
        input.compatibleCategoryIds.map(async (id) => {
          try {
            return await categoryService.getById(actor, id);
          } catch (error) {
            if (error instanceof CatalogError && error.code === "NOT_FOUND")
              throw new CatalogError("VALIDATION_FAILED");
            throw error;
          }
        }),
      );
      const sizes = sizeData.read();
      if (
        categories.some(({ status }) => status !== "active") ||
        input.rows.some(
          ({ sizeId }) =>
            !sizes.some(
              (size) => size.id === sizeId && size.status === "active",
            ),
        )
      ) {
        throw new CatalogError("VALIDATION_FAILED");
      }
    },
    true,
    (previous, fields) => {
      for (const column of fields.measurements) {
        const previousKey = previous.measurements.find(
          ({ id }) => id === column.id,
        )?.key;
        const previousId = previous.measurements.find(
          ({ key }) => key === column.key,
        )?.id;
        if (
          (previousKey && previousKey !== column.key) ||
          (previousId && previousId !== column.id)
        ) {
          throw new CatalogError("VALIDATION_FAILED");
        }
      }
    },
  );

  async function references(actor: Actor) {
    authorize(actor, attributePermissions.read);
    const categories: Category[] = [];
    let page = 1;
    let total = 0;
    do {
      const result = await categoryService.list(actor, {
        search: "",
        status: "all",
        page: page++,
        pageSize: 100,
        sortBy: "sortOrder",
        sortDirection: "asc",
      });
      categories.push(...result.items);
      total = result.total;
    } while (categories.length < total);
    return {
      categories,
      sizes: sizeData
        .read()
        .sort(
          (a, b) =>
            a.sortOrder - b.sortOrder || collator.compare(a.code, b.code),
        ),
    };
  }

  return { colors, sizes, guides, references };
}

function stripMetadata<T extends Metadata>(row: T) {
  const {
    id: _id,
    status: _status,
    revision: _revision,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    ...fields
  } = row;
  return fields;
}

export const attributeServices = createAttributeServices({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
