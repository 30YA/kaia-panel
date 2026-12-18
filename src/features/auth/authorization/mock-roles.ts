import { normalizePermissions } from "./access";
import { type Permission, permissions as p } from "./permissions";

type MockRoleId =
  | "owner"
  | "administrator"
  | "catalog_manager"
  | "inventory_manager"
  | "fulfillment_operator"
  | "finance_operator"
  | "finance_reviewer"
  | "support_agent"
  | "content_editor"
  | "analyst";

interface MockRole {
  id: MockRoleId;
  name: string;
  displayName: string;
  description: string;
  permissions: readonly Permission[];
}

const catalog = [
  p.productsRead,
  p.productsCreate,
  p.productsUpdate,
  p.productsArchive,
  p.productsPublish,
  p.categoriesRead,
  p.categoriesCreate,
  p.categoriesUpdate,
  p.categoriesArchive,
  p.collectionsRead,
  p.collectionsCreate,
  p.collectionsUpdate,
  p.collectionsArchive,
  p.collectionsPublish,
  p.attributesRead,
  p.attributesCreate,
  p.attributesUpdate,
  p.attributesArchive,
  p.mediaRead,
  p.mediaUpload,
  p.mediaUpdate,
  p.mediaDelete,
];

export const mockRoles: readonly MockRole[] = [
  {
    id: "owner",
    name: "Owner",
    displayName: "مالک فروشگاه",
    description: "همهٔ مجوزهای ثبت‌شده در محیط آزمایشی",
    permissions: Object.values(p),
  },
  {
    id: "administrator",
    name: "Administrator",
    displayName: "مدیر فروشگاه",
    description: "عملیات روزمرهٔ فروشگاه",
    permissions: [
      p.dashboardRead,
      ...catalog,
      p.inventoryRead,
      p.ordersRead,
      p.ordersProcess,
      p.ordersShip,
      p.promotionsRead,
      p.promotionsCreate,
      p.promotionsUpdate,
      p.promotionsActivate,
      p.promotionsDeactivate,
      p.shippingRead,
      p.shippingUpdate,
      p.customersRead,
      p.supportRead,
      p.returnsRead,
      p.contentRead,
      p.reviewsRead,
      p.notificationsRead,
      p.analyticsRead,
      p.settingsRead,
    ],
  },
  {
    id: "catalog_manager",
    name: "Catalog Manager",
    displayName: "مدیر کاتالوگ",
    description: "مدیریت کاتالوگ و رسانه‌های محصول",
    permissions: [p.dashboardRead, ...catalog],
  },
  {
    id: "inventory_manager",
    name: "Inventory Manager",
    displayName: "مدیر موجودی",
    description: "بررسی محصولات، اصلاح موجودی و مشاهدهٔ تاریخچه",
    permissions: [
      p.dashboardRead,
      p.productsRead,
      p.inventoryRead,
      p.inventoryAdjust,
      p.inventoryHistoryRead,
      p.inventoryReceive,
      p.inventoryThresholdUpdate,
      p.inventoryReservationsRead,
      p.inventoryCountsRead,
      p.inventoryCountsCreate,
      p.inventoryCountsUpdate,
      p.inventoryCountsApply,
      p.inventoryCountsCancel,
    ],
  },
  {
    id: "fulfillment_operator",
    name: "Fulfillment Operator",
    displayName: "مسئول پردازش سفارش",
    description: "پردازش و ثبت ارسال سفارش",
    permissions: [
      p.dashboardRead,
      p.ordersRead,
      p.ordersProcess,
      p.ordersPick,
      p.ordersPack,
      p.ordersShip,
      p.ordersNotesRead,
      p.ordersNotesCreate,
      p.ordersCustomerDetailsRead,
      p.ordersPrint,
      p.shipmentsRead,
      p.shipmentsUpdate,
    ],
  },
  {
    id: "finance_operator",
    name: "Finance Operator",
    displayName: "مسئول مالی",
    description: "تطبیق پرداخت و ثبت درخواست بازپرداخت",
    permissions: [
      p.dashboardRead,
      p.ordersRead,
      p.paymentsRead,
      p.paymentsReconcile,
      p.financeRead,
      p.financeSummaryRead,
      p.refundsReview,
      p.refundsCancel,
      p.reconciliationRead,
      p.reconciliationReview,
      p.settlementsRead,
      p.financeNotesRead,
      p.financeNotesCreate,
      p.financeExport,
      p.refundsRead,
      p.refundsRequest,
    ],
  },
  {
    id: "finance_reviewer",
    name: "Finance Reviewer",
    displayName: "بازبین مالی",
    description: "بازبینی و تأیید درخواست مالی",
    permissions: [
      p.dashboardRead,
      p.ordersRead,
      p.financeRead,
      p.financeSummaryRead,
      p.paymentsRead,
      p.refundsRead,
      p.refundsReview,
      p.refundsApprove,
      p.refundsReject,
      p.reconciliationRead,
      p.reconciliationReview,
      p.reconciliationResolve,
      p.financeNotesRead,
    ],
  },
  {
    id: "support_agent",
    name: "Support Agent",
    displayName: "کارشناس پشتیبانی",
    description: "پیگیری تیکت و بررسی مرجوعی",
    permissions: [
      p.dashboardRead,
      p.ordersRead,
      p.ordersCancelRequest,
      p.ordersNotesRead,
      p.ordersNotesCreate,
      p.customersRead,
      p.supportRead,
      p.supportReply,
      p.returnsRead,
      p.returnsReview,
    ],
  },
  {
    id: "content_editor",
    name: "Content Editor",
    displayName: "ویرایشگر محتوا",
    description: "مدیریت محتوای فروشگاه و رسانه‌های مرتبط",
    permissions: [
      p.dashboardRead,
      p.contentRead,
      p.contentCreate,
      p.contentUpdate,
      p.contentPublish,
      p.mediaRead,
      p.mediaUpload,
      p.mediaUpdate,
    ],
  },
  {
    id: "analyst",
    name: "Analyst",
    displayName: "تحلیلگر",
    description: "مشاهدهٔ داشبورد و گزارش‌ها",
    permissions: [p.dashboardRead, p.analyticsRead],
  },
];

export function resolveMockPermissions(
  roleIds: readonly string[],
): Permission[] {
  return normalizePermissions(
    mockRoles.flatMap((role) =>
      roleIds.includes(role.id) ? role.permissions : [],
    ),
  );
}
