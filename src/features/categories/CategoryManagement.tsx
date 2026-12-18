"use client";

import { CatalogManager } from "@/features/catalog-taxonomy/components/CatalogManager";
import {
  categorySchema,
  categoryStatuses,
} from "@/features/catalog-taxonomy/model";
import { categoryPermissions, categoryService } from "./service";

export function CategoryManagement() {
  return (
    <CatalogManager
      config={{
        key: "categories",
        title: "دسته‌بندی‌ها",
        singular: "دسته‌بندی",
        description:
          "نوع محصول، وضعیت و ترتیب نمایش دسته‌بندی‌ها را مدیریت کنید.",
        statuses: categoryStatuses,
        policy: categoryPermissions,
        schema: categorySchema,
        service: categoryService,
      }}
    />
  );
}
