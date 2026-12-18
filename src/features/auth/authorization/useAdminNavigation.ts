"use client";

import { adminNavigation } from "@/core/config/admin-navigation";
import { filterAdminNavigation } from "./navigation";
import { usePermissions } from "./usePermissions";

export function useAdminNavigation() {
  const { canAll } = usePermissions();
  return filterAdminNavigation(adminNavigation, canAll);
}
