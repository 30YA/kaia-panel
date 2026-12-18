import {
  Box,
  CreditCard,
  FolderTree,
  History,
  Images,
  Landmark,
  Layers,
  LayoutDashboard,
  ListChecks,
  type LucideIcon,
  PackageCheck,
  Palette,
  Receipt,
  Ruler,
  Table2,
  Truck,
  Wallet,
  Warehouse,
} from "lucide-react";
import {
  type Permission,
  permissions,
} from "../../features/auth/authorization/permissions";
import {
  categoriesPath,
  collectionsPath,
  colorsPath,
  dashboardPath,
  mediaPath,
  productsPath,
  sizeGuidesPath,
  sizesPath,
} from "../../features/auth/redirect";

export interface AdminNavigationItem {
  id: string;
  title: string;
  href: string;
  icon: LucideIcon;
  children?: readonly AdminNavigationItem[];
  requiredPermissions: readonly Permission[];
  availability: "available" | "planned";
}

export interface AdminNavigationGroup {
  id: string;
  title: string;
  items: readonly AdminNavigationItem[];
}

export const dashboardNavigationItem = {
  id: "dashboard",
  title: "داشبورد",
  href: dashboardPath,
  icon: LayoutDashboard,
  requiredPermissions: [permissions.dashboardRead],
  availability: "available",
} satisfies AdminNavigationItem;

export const categoryNavigationItem = {
  id: "categories",
  title: "دسته‌بندی‌ها",
  href: categoriesPath,
  icon: FolderTree,
  requiredPermissions: [permissions.categoriesRead],
  availability: "available",
} satisfies AdminNavigationItem;

export const collectionNavigationItem = {
  id: "collections",
  title: "کالکشن‌ها",
  href: collectionsPath,
  icon: Layers,
  requiredPermissions: [permissions.collectionsRead],
  availability: "available",
} satisfies AdminNavigationItem;

export const attributeNavigation = [
  { id: "colors", title: "رنگ‌ها", href: colorsPath, icon: Palette },
  { id: "sizes", title: "سایزها", href: sizesPath, icon: Ruler },
  {
    id: "size-guides",
    title: "راهنمای سایز",
    href: sizeGuidesPath,
    icon: Table2,
  },
].map((item) => ({
  ...item,
  requiredPermissions: [permissions.attributesRead],
  availability: "available" as const,
}));

export const adminNavigation: readonly AdminNavigationGroup[] = [
  { id: "overview", title: "نمای کلی", items: [dashboardNavigationItem] },
  {
    id: "catalog",
    title: "کاتالوگ",
    items: [
      {
        id: "products",
        title: "محصولات",
        href: productsPath,
        icon: Box,
        requiredPermissions: [permissions.productsRead],
        availability: "available",
      },
      categoryNavigationItem,
      collectionNavigationItem,
      ...attributeNavigation,
      {
        id: "media",
        title: "رسانه‌ها",
        href: mediaPath,
        icon: Images,
        requiredPermissions: [permissions.mediaRead],
        availability: "available",
      },
    ],
  },
  {
    id: "inventory",
    title: "مدیریت موجودی",
    items: [
      {
        id: "inventory-stock",
        title: "موجودی کالاها",
        href: "/inventory",
        icon: Warehouse,
        requiredPermissions: [permissions.inventoryRead],
        availability: "available",
      },
      {
        id: "inventory-movements",
        title: "گردش موجودی",
        href: "/inventory/movements",
        icon: History,
        requiredPermissions: [permissions.inventoryHistoryRead],
        availability: "available",
      },
      {
        id: "inventory-reservations",
        title: "رزروهای موجودی",
        href: "/inventory/reservations",
        icon: PackageCheck,
        requiredPermissions: [permissions.inventoryReservationsRead],
        availability: "available",
      },
      {
        id: "inventory-counts",
        title: "شمارش انبار",
        href: "/inventory/counts",
        icon: ListChecks,
        requiredPermissions: [permissions.inventoryCountsRead],
        availability: "available",
      },
    ],
  },
  {
    id: "orders",
    title: "مدیریت سفارش",
    items: [
      {
        id: "orders-list",
        title: "سفارش‌ها",
        href: "/orders",
        icon: Box,
        requiredPermissions: [permissions.ordersRead],
        availability: "available",
      },
      {
        id: "orders-fulfillment",
        title: "صف آماده‌سازی",
        href: "/orders/fulfillment",
        icon: ListChecks,
        requiredPermissions: [
          permissions.ordersRead,
          permissions.ordersProcess,
        ],
        availability: "available",
      },
      {
        id: "orders-shipments",
        title: "مرسوله‌ها",
        href: "/orders/shipments",
        icon: Truck,
        requiredPermissions: [
          permissions.ordersRead,
          permissions.shipmentsRead,
        ],
        availability: "available",
      },
    ],
  },
  {
    id: "finance",
    title: "امور مالی",
    items: [
      {
        id: "finance-overview",
        title: "نمای کلی مالی",
        href: "/finance",
        icon: Wallet,
        requiredPermissions: [
          permissions.financeRead,
          permissions.financeSummaryRead,
        ],
        availability: "available",
      },
      {
        id: "finance-payments",
        title: "تراکنش‌ها",
        href: "/payments",
        icon: CreditCard,
        requiredPermissions: [
          permissions.financeRead,
          permissions.paymentsRead,
        ],
        availability: "available",
      },
      {
        id: "finance-refunds",
        title: "بازپرداخت‌ها",
        href: "/refunds",
        icon: Receipt,
        requiredPermissions: [permissions.financeRead, permissions.refundsRead],
        availability: "available",
      },
      {
        id: "finance-issues",
        title: "مغایرت‌های مالی",
        href: "/finance/reconciliation",
        icon: ListChecks,
        requiredPermissions: [
          permissions.financeRead,
          permissions.reconciliationRead,
        ],
        availability: "available",
      },
      {
        id: "finance-settlements",
        title: "تسویه‌ها",
        href: "/finance/settlements",
        icon: Landmark,
        requiredPermissions: [
          permissions.financeRead,
          permissions.settlementsRead,
        ],
        availability: "available",
      },
    ],
  },
];
