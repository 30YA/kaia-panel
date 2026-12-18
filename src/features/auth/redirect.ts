export const dashboardPath = "/dashboard";

export const categoriesPath = "/categories";
export const collectionsPath = "/collections";

export const colorsPath = "/attributes/colors";
export const sizesPath = "/attributes/sizes";
export const sizeGuidesPath = "/size-guides";

export const productsPath = "/products";
export const mediaPath = "/media";

const allowedReturnPaths: ReadonlySet<string> = new Set([
  dashboardPath,
  categoriesPath,
  collectionsPath,
  colorsPath,
  sizesPath,
  sizeGuidesPath,
  productsPath,
  mediaPath,
  "/inventory",
  "/inventory/movements",
  "/inventory/reservations",
  "/inventory/counts",
  "/orders",
  "/orders/fulfillment",
  "/orders/shipments",
  "/finance",
  "/payments",
  "/refunds",
  "/finance/reconciliation",
  "/finance/settlements",
]);

export function safeAdminReturnPath(value: unknown): string {
  return typeof value === "string" && allowedReturnPaths.has(value)
    ? value
    : dashboardPath;
}
