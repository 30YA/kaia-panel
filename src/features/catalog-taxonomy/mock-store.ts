import { z } from "zod";
import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import type { Permission } from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import { readSnapshot, usage } from "../products/snapshot";
import {
  type CatalogFields,
  type CatalogPage,
  type CatalogQuery,
  type CatalogStatus,
  catalogFields,
  catalogPageSizes,
  collectionPublicationSchema,
} from "./model";

export type CatalogErrorCode =
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION_FAILED"
  | "DUPLICATE_SLUG"
  | "STALE_REVISION"
  | "INVALID_TRANSITION"
  | "SLUG_LOCKED"
  | "LINKED_PRODUCTS"
  | "UNAVAILABLE";

export class CatalogError extends Error {
  constructor(public readonly code: CatalogErrorCode) {
    super(code);
    this.name = "CatalogError";
  }
}

type RecordShape<S extends CatalogStatus> = CatalogFields & {
  id: string;
  status: S;
  revision: number;
  productCount: number | null;
  updatedAt: string | null;
};

export interface CatalogService<
  S extends CatalogStatus,
  T extends RecordShape<S>,
> {
  list(
    actor: AdminIdentity | null,
    query: CatalogQuery<S>,
  ): Promise<CatalogPage<T>>;
  getById(actor: AdminIdentity | null, id: string): Promise<T>;
  create(actor: AdminIdentity | null, input: CatalogFields): Promise<T>;
  update(
    actor: AdminIdentity | null,
    id: string,
    revision: number,
    input: CatalogFields,
  ): Promise<T>;
  archive(
    actor: AdminIdentity | null,
    id: string,
    revision: number,
  ): Promise<T>;
}

export interface CatalogPolicy {
  read: Permission;
  create: Permission;
  update: Permission;
  archive: Permission;
}

type StorageFactory = () => Pick<Storage, "getItem" | "setItem">;
export interface MockStoreOptions<
  S extends CatalogStatus,
  T extends RecordShape<S>,
> {
  key: string;
  seeds: readonly T[];
  statuses: readonly S[];
  policy: CatalogPolicy;
  makeRecord: (fields: CatalogFields, id: string, timestamp: string) => T;
  getStorage: StorageFactory;
  now?: () => Date;
  enabled: boolean;
}

// Storage contains mutable fields only. Membership and existing media come from the handoff projection.
const savedRow = catalogFields.extend({
  id: z.string().min(1),
  revision: z.number().int().positive(),
  status: z.string(),
  createdAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime().nullable(),
  publishedAt: z.iso.datetime().nullable().optional(),
});
type SavedRow = z.infer<typeof savedRow>;

export function createMockStore<
  S extends CatalogStatus,
  T extends RecordShape<S> & {
    createdAt: string | null;
    image: unknown;
    publishedAt?: string | null;
  },
>(options: MockStoreOptions<S, T>) {
  function authorize(actor: AdminIdentity | null, permission: Permission) {
    if (!options.enabled) throw new CatalogError("UNAVAILABLE");
    if (!hasPermission(actor, permission)) throw new CatalogError("FORBIDDEN");
  }

  function records(): T[] {
    const kind = options.key.includes(":categories:")
      ? "categories"
      : "collections";
    const project = (row: T): T => {
      const storage = options.getStorage();
      const productCount = usage(storage, kind, row.id);
      try {
        const snapshot = readSnapshot(storage);
        const id = snapshot.taxonomyMedia[kind][row.id];
        const asset = snapshot.media.find((item) => item.id === id);
        return {
          ...row,
          productCount,
          image: asset
            ? { src: asset.reference ?? "", alt: asset.alt, assetId: asset.id }
            : null,
        };
      } catch {
        return { ...row, productCount };
      }
    };

    try {
      const storage = options.getStorage();
      const raw = storage.getItem(options.key);
      if (raw === null) return options.seeds.map(project);
      const saved = z.array(savedRow).parse(JSON.parse(raw));
      return saved.map((row) => {
        const status = options.statuses.find((status) => status === row.status);
        if (!status) throw new CatalogError("UNAVAILABLE");
        const seed = options.seeds.find(({ id }) => id === row.id);
        const { publishedAt, ...fields } = row;
        const base =
          seed ?? options.makeRecord(fields, row.id, row.createdAt ?? "");
        const publication =
          "publishedAt" in base ? { publishedAt: publishedAt ?? null } : {};
        return project({ ...base, ...fields, ...publication, status });
      });
    } catch {
      throw new CatalogError("UNAVAILABLE");
    }
  }

  function save(rows: readonly T[]) {
    const snapshot: SavedRow[] = rows.map(
      ({
        id,
        name,
        slug,
        description,
        sortOrder,
        revision,
        status,
        createdAt,
        updatedAt,
        publishedAt,
      }) => ({
        id,
        name,
        slug,
        description,
        sortOrder,
        revision,
        status,
        createdAt,
        updatedAt,
        publishedAt,
      }),
    );
    try {
      options.getStorage().setItem(options.key, JSON.stringify(snapshot));
    } catch {
      throw new CatalogError("UNAVAILABLE");
    }
  }

  const timestamp = () => (options.now?.() ?? new Date()).toISOString();

  function requireRow(rows: readonly T[], id: string) {
    const row = rows.find((row) => row.id === id);
    if (!row) throw new CatalogError("NOT_FOUND");
    return row;
  }

  function mutate(
    actor: AdminIdentity | null,
    permission: Permission,
    id: string,
    revision: number,
    apply: (row: T, rows: readonly T[], time: string) => T,
  ): T {
    authorize(actor, permission);
    const rows = records();
    const row = requireRow(rows, id);
    if (row.revision !== revision) throw new CatalogError("STALE_REVISION");
    if (row.status === "archived") throw new CatalogError("INVALID_TRANSITION");
    const time = timestamp();
    const next = {
      ...apply(row, rows, time),
      revision: row.revision + 1,
      updatedAt: time,
    };
    save(rows.map((item) => (item.id === id ? next : item)));
    return next;
  }

  function validate(
    input: CatalogFields,
    rows: readonly T[],
    id?: string,
  ): CatalogFields {
    const parsed = catalogFields.safeParse(input);
    if (!parsed.success) throw new CatalogError("VALIDATION_FAILED");
    if (rows.some((row) => row.id !== id && row.slug === parsed.data.slug)) {
      throw new CatalogError("DUPLICATE_SLUG");
    }
    return parsed.data;
  }

  const service: CatalogService<S, T> = {
    async list(actor, query) {
      authorize(actor, options.policy.read);
      return listCatalog<S, T>(records(), query);
    },
    async getById(actor, id) {
      authorize(actor, options.policy.read);
      return requireRow(records(), id);
    },
    async create(actor, input) {
      authorize(actor, options.policy.create);
      const rows = records();
      const fields = validate(input, rows);
      // Stable after creation, independent of later slug changes.
      const id = `${options.key.split(":").at(-2)}-${rows.length + 1}`;
      const row = options.makeRecord(fields, id, timestamp());
      save([...rows, row]);
      return row;
    },
    async update(actor, id, revision, input) {
      return mutate(actor, options.policy.update, id, revision, (row, rows) => {
        const fields = validate(input, rows, id);
        if (row.status !== "draft" && row.slug !== fields.slug) {
          throw new CatalogError("SLUG_LOCKED");
        }
        if (
          row.status === "published" &&
          !collectionPublicationSchema.safeParse(fields).success
        ) {
          throw new CatalogError("VALIDATION_FAILED");
        }
        return { ...row, ...fields };
      });
    },
    async archive(actor, id, revision) {
      return mutate(actor, options.policy.archive, id, revision, (row) => {
        if (row.productCount !== 0) throw new CatalogError("LINKED_PRODUCTS");
        const status = options.statuses.find((status) => status === "archived");
        if (!status) throw new CatalogError("INVALID_TRANSITION");
        return { ...row, status };
      });
    },
  };
  return { service, mutate };
}

const collator = new Intl.Collator("fa", { numeric: true });

export function listCatalog<S extends CatalogStatus, T extends RecordShape<S>>(
  rows: readonly T[],
  query: CatalogQuery<S>,
): CatalogPage<T> {
  const search = normalizePersianSearch(query.search.trim().slice(0, 100));
  const matches = rows.filter(
    (row) =>
      (query.status === "all" || row.status === query.status) &&
      (!search ||
        [row.name, row.slug].some((value) =>
          normalizePersianSearch(value).includes(search),
        )),
  );
  matches.sort((a, b) => {
    const difference =
      query.sortBy === "sortOrder"
        ? a.sortOrder - b.sortOrder
        : query.sortBy === "name"
          ? collator.compare(a.name, b.name)
          : collator.compare(a.updatedAt ?? "", b.updatedAt ?? "");
    return (
      difference * (query.sortDirection === "desc" ? -1 : 1) ||
      collator.compare(a.id, b.id)
    );
  });
  const pageSize =
    catalogPageSizes.find((size) => size === query.pageSize) ??
    catalogPageSizes[0];
  const requested = Number.isSafeInteger(query.page) ? query.page : 1;
  const page = Math.max(
    1,
    Math.min(requested, Math.ceil(matches.length / pageSize)),
  );
  return {
    items: matches.slice((page - 1) * pageSize, page * pageSize),
    total: matches.length,
    page,
    pageSize,
  };
}
