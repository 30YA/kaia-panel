import type {
  AdminNavigationGroup,
  AdminNavigationItem,
} from "../../../core/config/admin-navigation";
import type { Permission } from "./permissions";

export function filterAdminNavigation(
  groups: readonly AdminNavigationGroup[],
  canAll: (permissions: readonly Permission[]) => boolean,
): AdminNavigationGroup[] {
  function filterItems(
    items: readonly AdminNavigationItem[],
  ): AdminNavigationItem[] {
    return items.flatMap((item) => {
      if (
        item.availability !== "available" ||
        !canAll(item.requiredPermissions)
      )
        return [];
      return [
        { ...item, children: item.children && filterItems(item.children) },
      ];
    });
  }

  return groups.flatMap((group) => {
    const items = filterItems(group.items);
    return items.length ? [{ ...group, items }] : [];
  });
}

export function flattenNavigation(
  items: readonly AdminNavigationItem[],
  depth = 0,
): { item: AdminNavigationItem; depth: number }[] {
  return items.flatMap((item) => [
    { item, depth },
    ...flattenNavigation(item.children ?? [], depth + 1),
  ]);
}

export function resolveAuthorizedDestination(
  requested: string,
  navigation: readonly AdminNavigationGroup[],
): string | undefined {
  const entries = flattenNavigation(navigation.flatMap((group) => group.items));
  return (
    entries.find(({ item }) => item.href === requested)?.item.href ??
    entries[0]?.item.href
  );
}
