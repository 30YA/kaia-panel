import { permissions } from "@/features/auth/authorization/permissions";
import { InventoryDetail } from "@/features/inventory/components/InventoryPages";
import { InventoryRoute } from "@/features/inventory/InventoryRoute";
export const metadata = { title: "جزئیات موجودی" };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ variantId: string }>;
  searchParams: Promise<{ action?: string }>;
}) {
  return (
    <InventoryRoute required={[permissions.inventoryRead]}>
      <InventoryDetail
        variantId={(await params).variantId}
        initialAction={(await searchParams).action}
      />
    </InventoryRoute>
  );
}
