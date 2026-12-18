import { permissions } from "../auth/authorization/permissions";
import type { AdminIdentity } from "../auth/types";
import {
  CatalogError,
  type CatalogService,
  createMockStore,
  type MockStoreOptions,
} from "../catalog-taxonomy/mock-store";
import {
  type Collection,
  type CollectionStatus,
  collectionPublicationSchema,
  collectionStatuses,
} from "../catalog-taxonomy/model";
import { collectionSeeds } from "../catalog-taxonomy/storefront-seeds";

export const collectionPermissions = {
  read: permissions.collectionsRead,
  create: permissions.collectionsCreate,
  update: permissions.collectionsUpdate,
  archive: permissions.collectionsArchive,
  publish: permissions.collectionsPublish,
};

export interface CollectionService
  extends CatalogService<CollectionStatus, Collection> {
  publish(
    actor: AdminIdentity | null,
    id: string,
    revision: number,
  ): Promise<Collection>;
}
type Runtime = Pick<
  MockStoreOptions<CollectionStatus, Collection>,
  "enabled" | "getStorage" | "now"
>;

export function createCollectionService(runtime: Runtime): CollectionService {
  const { service, mutate } = createMockStore<CollectionStatus, Collection>({
    ...runtime,
    key: "kaia-admin:collections:v1",
    seeds: collectionSeeds,
    statuses: collectionStatuses,
    policy: collectionPermissions,
    makeRecord: (fields, id, timestamp) => ({
      ...fields,
      id,
      status: "draft",
      productCount: 0,
      revision: 1,
      image: null,
      publishedAt: null,
      createdAt: timestamp,
      updatedAt: timestamp,
    }),
  });
  return {
    ...service,
    async publish(actor, id, revision) {
      return mutate(
        actor,
        collectionPermissions.publish,
        id,
        revision,
        (row, _rows, publishedAt) => {
          if (row.status !== "draft")
            throw new CatalogError("INVALID_TRANSITION");
          const { name, slug, description, sortOrder } = row;
          if (
            !collectionPublicationSchema.safeParse({
              name,
              slug,
              description,
              sortOrder,
            }).success
          ) {
            throw new CatalogError("VALIDATION_FAILED");
          }
          return { ...row, status: "published", publishedAt };
        },
      );
    },
  };
}

export const collectionService = createCollectionService({
  enabled:
    process.env.NODE_ENV === "development" || process.env.NODE_ENV === "test",
  getStorage: () => window.sessionStorage,
});
