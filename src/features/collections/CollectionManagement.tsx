"use client";

import { CatalogManager } from "@/features/catalog-taxonomy/components/CatalogManager";
import {
  collectionSchema,
  collectionStatuses,
} from "@/features/catalog-taxonomy/model";
import { collectionPermissions, collectionService } from "./service";

export function CollectionManagement() {
  return (
    <CatalogManager
      config={{
        key: "collections",
        title: "کالکشن‌ها",
        singular: "کالکشن",
        description: "پیش‌نویس، انتشار و ترتیب نمایش کالکشن‌ها را مدیریت کنید.",
        statuses: collectionStatuses,
        policy: collectionPermissions,
        schema: collectionSchema,
        service: collectionService,
        publication: {
          permission: collectionPermissions.publish,
          run: collectionService.publish,
        },
      }}
    />
  );
}
