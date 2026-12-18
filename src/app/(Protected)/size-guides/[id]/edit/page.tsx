import { permissions } from "@/features/auth/authorization/permissions";
import { AttributeRoute } from "@/features/product-attributes/AttributeRoute";
import { SizeGuideEditor } from "@/features/product-attributes/components/SizeGuideEditor";
export const metadata = { title: "ویرایش راهنمای سایز" };
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AttributeRoute permission={permissions.attributesUpdate}>
      <SizeGuideEditor id={(await params).id} />
    </AttributeRoute>
  );
}
