import { permissions } from "../auth/authorization/permissions";
import {
  type CatalogService,
  createMockStore,
  type MockStoreOptions,
} from "../catalog-taxonomy/mock-store";
import {
  type Category,
  type CategoryStatus,
  categoryStatuses,
} from "../catalog-taxonomy/model";
import { categorySeeds } from "../catalog-taxonomy/storefront-seeds";

export const categoryPermissions = {
  read: permissions.categoriesRead,
  create: permissions.categoriesCreate,
  update: permissions.categoriesUpdate,
  archive: permissions.categoriesArchive,
};

export type CategoryService = CatalogService<CategoryStatus, Category>;
type Runtime = Pick<
  MockStoreOptions<CategoryStatus, Category>,
  "enabled" | "getStorage" | "now"
>;

export function createCategoryService(runtime: Runtime): CategoryService {
  return createMockStore<CategoryStatus, Category>({
    ...runtime,
    key: "kaia-admin:categories:v1",
    seeds: categorySeeds,
    statuses: categoryStatuses,
    policy: categoryPermissions,
    makeRecord: (fields, id, timestamp) => ({
      ...fields,
      id,
      status: "active",
      productCount: 0,
      image: null,
      revision: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
  }).service;
}

export const categoryService = createCategoryService({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
