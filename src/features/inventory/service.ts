import { z } from "zod";
import { normalizePersianSearch } from "../../core/utils/persian";
import { hasPermission } from "../auth/authorization/access";
import {
  type Permission,
  permissions as p,
} from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import {
  categorySeeds,
  collectionSeeds,
} from "../catalog-taxonomy/storefront-seeds";
import {
  storefrontColors,
  storefrontSizes,
} from "../product-attributes/storefront-reference";
import type { Product, Variant } from "../products/model";
import { type CatalogStorage, readSnapshot } from "../products/snapshot";
import {
  adjustSchema,
  availability,
  commandSchema,
  countCreateSchema,
  countUpdateSchema,
  holdsStock,
  InventoryError,
  type InventoryRecord,
  type InventorySnapshot,
  type Movement,
  quantity,
  type Reservation,
  receiveSchema,
  type StockCount,
  type StockStatus,
  stockStatus,
  thresholdSchema,
  totals,
} from "./model";
import { inventoryStorageKey, readInventory } from "./storage";

type Actor = AdminIdentity | null;
type Runtime = {
  enabled: boolean;
  getStorage: () => CatalogStorage;
  now?: () => Date;
};
type Input<T extends z.ZodType> = z.input<T>;
type Result = InventoryRecord | StockCount;
export type InventoryQuery = {
  search?: string;
  productId?: string;
  categoryId?: string;
  collectionId?: string;
  colorId?: string;
  sizeId?: string;
  status?: StockStatus;
  productStatus?: Product["status"];
  variantStatus?: Variant["status"];
  sort?: "sku" | "available" | "updated";
  page?: number;
  pageSize?: number;
};
export type HistoryQuery = {
  search?: string;
  variantId?: string;
  productId?: string;
  type?: Movement["type"];
  reason?: Movement["reason"];
  actorId?: string;
  from?: string;
  to?: string;
  oldest?: boolean;
  page?: number;
  pageSize?: number;
};
export type ReservationQuery = {
  search?: string;
  variantId?: string;
  productId?: string;
  status?: Reservation["status"];
  expiration?: "past" | "future" | "none";
  page?: number;
  pageSize?: number;
};

export interface VariantReference {
  productId: string;
  productName: string;
  slug: string;
  productStatus: Product["status"];
  categoryId: string;
  collectionIds: string[];
  imageId: string | null;
  variantId: string;
  sku: string;
  variantStatus: Variant["status"];
  colorId: string;
  sizeId: string;
  color: string;
  size: string;
}
export interface InventoryRow extends VariantReference {
  record: InventoryRecord | null;
  available: number | null;
  stockStatus: StockStatus;
  inconsistent: boolean;
  sellable: boolean;
}

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const validated = schema.safeParse(input);
  if (!validated.success) throw new InventoryError("INVALID");
  return validated.data;
}

function paginate<T>(items: T[], query: { page?: number; pageSize?: number }) {
  const pageSize =
    [10, 20, 50, 100].find((size) => size === query.pageSize) ?? 10;
  const page = Math.max(
    1,
    Math.min(
      Number.isSafeInteger(query.page) ? (query.page ?? 1) : 1,
      Math.ceil(items.length / pageSize),
    ),
  );
  return {
    items: items.slice((page - 1) * pageSize, page * pageSize),
    page,
    pageSize,
    total: items.length,
  };
}

const labelsSchema = z.array(
  z.object({
    id: z.string(),
    name: z.string().optional(),
    code: z.string().optional(),
  }),
);

export function createInventoryService(runtime: Runtime) {
  function authorize(actor: Actor, permission: Permission) {
    if (!runtime.enabled) throw new InventoryError("UNAVAILABLE");
    if (!actor || !hasPermission(actor, permission))
      throw new InventoryError("FORBIDDEN");
    return actor;
  }
  const time = () => (runtime.now?.() ?? new Date()).toISOString();

  function catalog(storage: CatalogStorage) {
    function labels(
      key: string,
      seed: readonly { id: string; name?: string; code?: string }[],
    ) {
      const raw = storage.getItem(`kaia-admin:${key}:v1`);
      const result = raw === null ? seed : labelsSchema.parse(JSON.parse(raw));
      return new Map(
        result.map((row) => [row.id, row.name ?? row.code ?? row.id]),
      );
    }
    try {
      const { products } = readSnapshot(storage);
      const colors = labels("colors", storefrontColors);
      const sizes = labels("sizes", storefrontSizes);
      const variants: VariantReference[] = products.flatMap((product) =>
        product.variants.map((variant) => ({
          productId: product.id,
          productName: product.name,
          slug: product.slug,
          productStatus: product.status,
          categoryId: product.categoryId,
          collectionIds: product.collectionIds,
          imageId: product.media.primaryId,
          variantId: variant.id,
          sku: variant.sku,
          variantStatus: variant.status,
          colorId: variant.colorId,
          sizeId: variant.sizeId,
          color: colors.get(variant.colorId) ?? variant.colorId,
          size: sizes.get(variant.sizeId) ?? variant.sizeId,
        })),
      );
      return {
        variants,
        categories: labels("categories", categorySeeds),
        collections: labels("collections", collectionSeeds),
      };
    } catch {
      throw new InventoryError("INCONSISTENT");
    }
  }

  function projection(
    ref: VariantReference,
    data: InventorySnapshot,
  ): InventoryRow {
    const record = data.records[ref.variantId] ?? null;
    const held = data.reservations
      .filter((row) => row.variantId === ref.variantId && holdsStock(row))
      .reduce((sum, row) => sum + row.quantity, 0);
    const inconsistent = record
      ? record.variantId !== ref.variantId || held !== record.reserved
      : held !== 0;
    const available =
      record && !inconsistent
        ? availability(record.onHand, record.reserved)
        : null;
    return {
      ...ref,
      record,
      available,
      inconsistent,
      stockStatus: stockStatus(available, record?.threshold ?? null),
      sellable:
        ref.productStatus === "published" &&
        ref.variantStatus === "active" &&
        available !== null &&
        available > 0,
    };
  }
  function detail(
    data: InventorySnapshot,
    refs: VariantReference[],
    variantId: string,
  ) {
    const ref = refs.find((row) => row.variantId === variantId);
    if (!ref) throw new InventoryError("NOT_FOUND");
    return projection(ref, data);
  }
  function matches(
    value: string | undefined,
    ...fields: (string | undefined)[]
  ) {
    const term = normalizePersianSearch((value ?? "").slice(0, 100));
    return (
      !term ||
      fields.some(
        (field) => field && normalizePersianSearch(field).includes(term),
      )
    );
  }
  function referenceSearch(ref: VariantReference | undefined) {
    return [
      ref?.productName,
      ref?.slug,
      ref?.productId,
      ref?.sku,
      ref?.variantId,
    ];
  }
  function writable(
    data: InventorySnapshot,
    refs: VariantReference[],
    id: string,
    version: number,
  ) {
    const row = detail(data, refs, id);
    if (row.productStatus === "archived" || row.variantStatus === "archived")
      throw new InventoryError("STATE");
    if (row.inconsistent) throw new InventoryError("INCONSISTENT");
    if ((row.record?.version ?? 0) !== version)
      throw new InventoryError("STALE");
    return row.record;
  }

  function transact<T extends Result>(
    actor: AdminIdentity,
    operation: string,
    resource: string,
    command: { commandId: string },
    apply: (data: InventorySnapshot, refs: VariantReference[]) => T,
  ): T {
    const storage = runtime.getStorage();
    const data = readInventory(storage);
    const key = JSON.stringify([actor.id, command.commandId]);
    const fingerprint = JSON.stringify([operation, resource, command]);
    const receipt = data.receipts.find((record) => record.key === key);
    if (receipt) {
      if (receipt.fingerprint !== fingerprint)
        throw new InventoryError("DUPLICATE");
      // The persisted result is validated on read and bound to this exact operation.
      return receipt.result as T;
    }
    const result = apply(data, catalog(storage).variants);
    data.receipts.push({ key, fingerprint, result });
    try {
      storage.setItem(inventoryStorageKey, JSON.stringify(data));
    } catch {
      throw new InventoryError("UNAVAILABLE");
    }
    return result;
  }

  function writeMovement(
    data: InventorySnapshot,
    actor: AdminIdentity,
    variantId: string,
    before: InventoryRecord | null,
    onHand: number,
    fields: Pick<
      Movement,
      | "type"
      | "reason"
      | "note"
      | "reference"
      | "referenceType"
      | "correlationId"
    >,
  ) {
    const reserved = before?.reserved ?? 0;
    if (!quantity.safeParse(onHand).success)
      throw new InventoryError("INVALID");
    if (onHand < reserved) throw new InventoryError("RESERVED");
    const version = (before?.version ?? 0) + 1;
    if (!Number.isSafeInteger(version)) throw new InventoryError("INVALID");
    const row = {
      id: before?.id ?? `stock:${variantId}`,
      variantId,
      onHand,
      reserved,
      threshold: before?.threshold ?? null,
      updatedAt: time(),
      version,
    };
    data.records[variantId] = row;
    data.movements.push({
      ...fields,
      id: `movement-${data.movements.length + 1}`,
      inventoryId: row.id,
      variantId,
      onHandDelta: onHand - (before?.onHand ?? 0),
      reservedDelta: 0,
      beforeOnHand: before?.onHand ?? 0,
      afterOnHand: onHand,
      beforeReserved: reserved,
      afterReserved: reserved,
      actorId: actor.id,
      occurredAt: row.updatedAt,
      version,
    });
    return row;
  }

  function uniqueIds(ids: readonly string[]) {
    if (new Set(ids).size !== ids.length) throw new InventoryError("INVALID");
  }
  function countById(data: InventorySnapshot, id: string) {
    const count = data.counts.find((row) => row.id === id);
    if (!count) throw new InventoryError("NOT_FOUND");
    return count;
  }
  function editableCount(data: InventorySnapshot, id: string, version: number) {
    const count = countById(data, id);
    if (count.version !== version) throw new InventoryError("STALE");
    if (count.status !== "draft") throw new InventoryError("STATE");
    return count;
  }

  return {
    async list(actor: Actor, query: InventoryQuery = {}) {
      authorize(actor, p.inventoryRead);
      const storage = runtime.getStorage();
      const { variants } = catalog(storage);
      const data = readInventory(storage);
      const rows = variants.map((ref) => projection(ref, data));
      const filtered = rows.filter(
        (row) =>
          matches(query.search, ...referenceSearch(row)) &&
          (!query.productId || row.productId === query.productId) &&
          (!query.categoryId || row.categoryId === query.categoryId) &&
          (!query.collectionId ||
            row.collectionIds.includes(query.collectionId)) &&
          (!query.colorId || row.colorId === query.colorId) &&
          (!query.sizeId || row.sizeId === query.sizeId) &&
          (!query.status || row.stockStatus === query.status) &&
          (!query.productStatus || row.productStatus === query.productStatus) &&
          (!query.variantStatus || row.variantStatus === query.variantStatus),
      );
      filtered.sort(
        (a, b) =>
          (query.sort === "available"
            ? (a.available ?? Infinity) - (b.available ?? Infinity)
            : query.sort === "updated"
              ? (b.record?.updatedAt ?? "").localeCompare(
                  a.record?.updatedAt ?? "",
                )
              : a.sku.localeCompare(b.sku)) ||
          a.variantId.localeCompare(b.variantId),
      );
      return {
        ...paginate(filtered, query),
        overview: totals(
          rows.filter(
            (row) =>
              row.variantStatus === "active" &&
              row.productStatus !== "archived",
          ),
        ),
      };
    },
    async references(
      actor: Actor,
      permission:
        | typeof p.inventoryRead
        | typeof p.inventoryHistoryRead
        | typeof p.inventoryReservationsRead
        | typeof p.inventoryCountsRead = p.inventoryRead,
    ) {
      if (
        permission !== p.inventoryRead &&
        permission !== p.inventoryHistoryRead &&
        permission !== p.inventoryReservationsRead &&
        permission !== p.inventoryCountsRead
      )
        throw new InventoryError("FORBIDDEN");
      authorize(actor, permission);
      const storage = runtime.getStorage();
      const result = catalog(storage);
      const countable =
        permission === p.inventoryCountsRead
          ? Object.keys(readInventory(storage).records)
          : [];
      return {
        countable,
        variants: result.variants,
        categories: [...result.categories],
        collections: [...result.collections],
      };
    },
    async get(actor: Actor, variantId: string) {
      authorize(actor, p.inventoryRead);
      const storage = runtime.getStorage();
      return detail(
        readInventory(storage),
        catalog(storage).variants,
        variantId,
      );
    },
    async productStocks(actor: Actor, productIds: readonly string[]) {
      authorize(actor, p.inventoryRead);
      const storage = runtime.getStorage();
      const data = readInventory(storage);
      return catalog(storage)
        .variants.filter((ref) => productIds.includes(ref.productId))
        .map((row) => projection(row, data));
    },
    async receive(
      actor: Actor,
      variantId: string,
      input: Input<typeof receiveSchema>,
    ) {
      const staff = authorize(actor, p.inventoryReceive);
      const fields = parse(receiveSchema, input);
      return transact(staff, "receive", variantId, fields, (data, refs) => {
        const before = writable(data, refs, variantId, fields.version);
        return writeMovement(
          data,
          staff,
          variantId,
          before,
          (before?.onHand ?? 0) + fields.amount,
          {
            type: before ? "received" : "opening",
            reason: before ? "receiving" : "opening",
            note: fields.note,
            reference: fields.reference,
            referenceType: "manual",
            correlationId: fields.commandId,
          },
        );
      });
    },
    async adjust(
      actor: Actor,
      variantId: string,
      input: Input<typeof adjustSchema>,
    ) {
      const staff = authorize(actor, p.inventoryAdjust);
      const fields = parse(adjustSchema, input);
      return transact(staff, "adjust", variantId, fields, (data, refs) => {
        const before = writable(data, refs, variantId, fields.version);
        if (!before) throw new InventoryError("STATE");
        const target =
          fields.direction === "target"
            ? fields.amount
            : fields.direction === "increase"
              ? before.onHand + fields.amount
              : before.onHand - fields.amount;
        if (
          target === before.onHand ||
          (target < before.onHand && !fields.confirmed)
        )
          throw new InventoryError("INVALID");
        return writeMovement(data, staff, variantId, before, target, {
          type: target > before.onHand ? "increase" : "decrease",
          reason: fields.reason,
          note: fields.note,
          reference: fields.reference,
          referenceType: "manual",
          correlationId: fields.commandId,
        });
      });
    },
    async threshold(
      actor: Actor,
      variantId: string,
      input: Input<typeof thresholdSchema>,
    ) {
      const staff = authorize(actor, p.inventoryThresholdUpdate);
      const fields = parse(thresholdSchema, input);
      return transact(staff, "threshold", variantId, fields, (data, refs) => {
        const before = writable(data, refs, variantId, fields.version);
        if (!before || before.threshold === fields.threshold)
          throw new InventoryError("STATE");
        const result = parse(z.object({ version: quantity }), {
          version: before.version + 1,
        });
        const next = {
          ...before,
          ...result,
          threshold: fields.threshold,
          updatedAt: time(),
        };
        data.records[variantId] = next;
        return next;
      });
    },
    async movements(actor: Actor, query: HistoryQuery = {}) {
      authorize(actor, p.inventoryHistoryRead);
      const storage = runtime.getStorage();
      const refs = new Map(
        catalog(storage).variants.map((ref) => [ref.variantId, ref]),
      );
      const items = readInventory(storage).movements.flatMap((row) => {
        const ref = refs.get(row.variantId);
        return (!query.variantId || row.variantId === query.variantId) &&
          (!query.productId || ref?.productId === query.productId) &&
          (!query.type || row.type === query.type) &&
          (!query.reason || row.reason === query.reason) &&
          (!query.actorId || row.actorId === query.actorId) &&
          (!query.from || row.occurredAt >= query.from) &&
          (!query.to || row.occurredAt <= query.to) &&
          matches(query.search, ...referenceSearch(ref), row.reference)
          ? [{ ...row, variant: ref }]
          : [];
      });
      items.sort(
        (a, b) =>
          (query.oldest ? 1 : -1) *
          (a.occurredAt.localeCompare(b.occurredAt) ||
            a.id.localeCompare(b.id, "en", { numeric: true })),
      );
      return paginate(items, query);
    },
    async reservations(actor: Actor, query: ReservationQuery = {}) {
      authorize(actor, p.inventoryReservationsRead);
      const storage = runtime.getStorage();
      const refs = new Map(
        catalog(storage).variants.map((ref) => [ref.variantId, ref]),
      );
      const now = time();
      const items = readInventory(storage).reservations.flatMap((row) => {
        const ref = refs.get(row.variantId);
        const expiration = !row.expiresAt
          ? "none"
          : row.expiresAt <= now
            ? "past"
            : "future";
        return (!query.variantId || row.variantId === query.variantId) &&
          (!query.productId || ref?.productId === query.productId) &&
          (!query.status || row.status === query.status) &&
          (!query.expiration || expiration === query.expiration) &&
          matches(
            query.search,
            ...referenceSearch(ref),
            row.id,
            row.referenceId,
          )
          ? [{ ...row, variant: ref, expiration }]
          : [];
      });
      return paginate(items, query);
    },
    async counts(
      actor: Actor,
      query: {
        variantId?: string;
        status?: StockCount["status"];
        page?: number;
        pageSize?: number;
      } = {},
    ) {
      authorize(actor, p.inventoryCountsRead);
      return paginate(
        readInventory(runtime.getStorage())
          .counts.filter(
            (row) =>
              (!query.variantId ||
                row.lines.some((line) => line.variantId === query.variantId)) &&
              (!query.status || row.status === query.status),
          )
          .reverse(),
        query,
      );
    },
    async count(actor: Actor, id: string) {
      authorize(actor, p.inventoryCountsRead);
      return countById(readInventory(runtime.getStorage()), id);
    },
    async createCount(actor: Actor, input: Input<typeof countCreateSchema>) {
      const staff = authorize(actor, p.inventoryCountsCreate);
      const fields = parse(countCreateSchema, input);
      uniqueIds(fields.variants);
      return transact(staff, "create-count", "", fields, (data, refs) => {
        const lines = fields.variants.map((variantId) => {
          const projected = detail(data, refs, variantId);
          const row = writable(
            data,
            refs,
            variantId,
            projected.record?.version ?? 0,
          );
          if (!row) throw new InventoryError("STATE");
          return {
            variantId,
            expectedOnHand: row.onHand,
            expectedVersion: row.version,
            counted: null,
            reason: null,
            note: "",
          };
        });
        const count: StockCount = {
          id: `count-${data.counts.length + 1}`,
          createdBy: staff.id,
          createdAt: time(),
          completedAt: null,
          completedBy: null,
          version: 1,
          notes: fields.notes,
          status: "draft",
          lines,
        };
        data.counts.push(count);
        return count;
      });
    },
    async updateCount(
      actor: Actor,
      id: string,
      input: Input<typeof countUpdateSchema>,
    ) {
      const staff = authorize(actor, p.inventoryCountsUpdate);
      const fields = parse(countUpdateSchema, input);
      uniqueIds(fields.lines.map(({ variantId }) => variantId));
      return transact(staff, "update-count", id, fields, (data) => {
        const count = editableCount(data, id, fields.version);
        if (count.lines.length !== fields.lines.length)
          throw new InventoryError("INVALID");
        const lines = count.lines.map((line) => {
          const entry = fields.lines.find(
            (row) => row.variantId === line.variantId,
          );
          if (!entry || (entry.reason === "other" && !entry.note.trim()))
            throw new InventoryError("INVALID");
          return { ...line, ...entry };
        });
        const next: StockCount = {
          ...count,
          lines,
          notes: fields.notes,
          version: count.version + 1,
        };
        data.counts = data.counts.map((row) => (row.id === id ? next : row));
        return next;
      });
    },
    async applyCount(
      actor: Actor,
      id: string,
      input: Input<typeof commandSchema>,
    ) {
      const staff = authorize(actor, p.inventoryCountsApply);
      const fields = parse(commandSchema, input);
      return transact(staff, "apply-count", id, fields, (data, refs) => {
        const count = editableCount(data, id, fields.version);
        uniqueIds(count.lines.map(({ variantId }) => variantId));
        const checked = count.lines.map((line) => {
          const record = writable(
            data,
            refs,
            line.variantId,
            line.expectedVersion,
          );
          if (
            !record ||
            line.counted === null ||
            (line.counted !== record.onHand && !line.reason)
          )
            throw new InventoryError("INVALID");
          if (record.onHand !== line.expectedOnHand)
            throw new InventoryError("STALE");
          if (line.counted < record.reserved)
            throw new InventoryError("RESERVED");
          return { line, record, counted: line.counted };
        });
        for (const { line, record, counted } of checked) {
          if (counted === record.onHand) continue;
          writeMovement(data, staff, line.variantId, record, counted, {
            type: "reconciled",
            reason: line.reason ?? "physical_count",
            note: line.note,
            reference: count.id,
            referenceType: "count",
            correlationId: fields.commandId,
          });
        }
        const next: StockCount = {
          ...count,
          status: "applied",
          completedAt: time(),
          completedBy: staff.id,
          version: count.version + 1,
        };
        data.counts = data.counts.map((row) => (row.id === id ? next : row));
        return next;
      });
    },
    async cancelCount(
      actor: Actor,
      id: string,
      input: Input<typeof commandSchema>,
    ) {
      const staff = authorize(actor, p.inventoryCountsCancel);
      const fields = parse(commandSchema, input);
      return transact(staff, "cancel-count", id, fields, (data) => {
        const count = editableCount(data, id, fields.version);
        const next: StockCount = {
          ...count,
          status: "cancelled",
          completedAt: time(),
          completedBy: staff.id,
          version: count.version + 1,
        };
        data.counts = data.counts.map((row) => (row.id === id ? next : row));
        return next;
      });
    },
  };
}

export const inventory = createInventoryService({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
